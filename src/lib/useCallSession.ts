"use client";

/** React hook that runs one call session (demo scenario or live agent) as a small state machine of phases. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Analysis, Verdict } from "./stageTracker";
import type { Scenario } from "./demoData";
import { hush, prefetch, say } from "./voice";
import { CLOSING, GOODBYE, GOODBYE_GRACE_MS, GREETING, SCAM_LINE, scenarioLines, scenarioVoice } from "./voiceLines";
import { connectAgent, type LiveCall } from "./liveAgent";
import { saveRecording, type TranscriptLine } from "./recordings";

export type Phase = "idle" | "connecting" | "live" | "playing" | "ended" | "blocked" | "unsupported" | "denied" | "error";

/** Runs one screened call: live with the LiveKit agent (recorded to this device) or a scripted demo scenario. */
export function useCallSession(onLevel: (level: number) => void) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);

  const run = useRef(0);
  const linesRef = useRef<TranscriptLine[]>([]);
  const segments = useRef(new Map<string, number>());
  const analysisRef = useRef<Analysis | null>(null);
  const live = useRef<LiveCall | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);

  const push = useCallback((line: TranscriptLine) => {
    linesRef.current = [...linesRef.current, line];
    setLines(linesRef.current);
  }, []);

  /** Adds a transcript segment, or updates it in place while the speaker is still talking. */
  const upsert = useCallback((segmentId: string, line: TranscriptLine) => {
    const at = segments.current.get(segmentId);
    if (at === undefined) {
      segments.current.set(segmentId, linesRef.current.length);
      linesRef.current = [...linesRef.current, line];
    } else {
      linesRef.current = linesRef.current.map((l, i) => (i === at ? line : l));
    }
    setLines(linesRef.current);
  }, []);

  const judge = useCallback(async (): Promise<Verdict> => {
    const caller = linesRef.current.filter((l) => l.who === "caller").map((l) => l.text);
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: caller.join(". ").slice(-4000) }),
    });
    if (!res.ok) return analysisRef.current?.verdict ?? "genuine";
    const body = (await res.json()) as { verdict: Verdict; analysis: Analysis };
    analysisRef.current = { ...body.analysis, verdict: body.verdict };
    setAnalysis(analysisRef.current);
    return body.verdict;
  }, []);

  /** Hangs up a live call and saves its recording on this device. */
  const finish = useCallback(async (): Promise<void> => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setSecondsLeft(null);
    setMuted(false);
    const call = live.current;
    live.current = null;
    if (!call) return;
    const audio = await call.stop();
    if (!audio) return;
    const a = analysisRef.current;
    const firstCaller = linesRef.current.find((l) => l.who === "caller")?.text;
    const id = crypto.randomUUID();
    await saveRecording({
      id,
      createdAt: new Date().toISOString(),
      title: firstCaller ? firstCaller.slice(0, 70) : "Live call (caller said nothing)",
      durationMs: Date.now() - startedAt.current,
      verdict: a?.verdict ?? "genuine",
      stagesReached: a?.stagesReached ?? [],
      reasons: a?.reasons ?? [],
      transcript: linesRef.current,
      audio,
    });
    setSavedId(id);
  }, []);

  const reset = useCallback((): number => {
    run.current += 1;
    linesRef.current = [];
    segments.current.clear();
    analysisRef.current = null;
    setLines([]);
    setAnalysis(null);
    setSavedId(null);
    setError("");
    return run.current;
  }, []);

  const block = useCallback(async (id: number): Promise<void> => {
    if (run.current !== id) return;
    run.current += 1;
    push({ who: "saathi", text: SCAM_LINE });
    setPhase("blocked");
    void say("saathi", SCAM_LINE, onLevel);
  }, [onLevel, push]);

  const stop = useCallback(async (): Promise<void> => {
    run.current += 1;
    hush();
    setPhase("ended");
    await finish();
  }, [finish]);

  /** Ends a live call from the agent's side (room closed or goodbye said). Safe to call twice. */
  const hangUp = useCallback((id: number): void => {
    if (run.current !== id || !live.current) return;
    run.current += 1;
    const verdict = analysisRef.current?.verdict;
    void finish().then(() => setPhase(verdict === "scam" ? "blocked" : "ended"));
  }, [finish]);

  const startLive = useCallback(async (): Promise<void> => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) {
      setPhase("unsupported");
      return;
    }
    const id = reset();
    setPhase("connecting");
    let call: LiveCall;
    try {
      call = await connectAgent({
        onLevel,
        onLine: (segmentId, line, final) => {
          if (run.current !== id) return;
          upsert(segmentId, line);
          if (final && line.who === "caller") void judge();
          if (final && line.who === "saathi" && GOODBYE.test(line.text)) setTimeout(() => hangUp(id), GOODBYE_GRACE_MS);
        },
        // The agent ends scam calls itself by closing the room.
        onEnd: () => hangUp(id),
      });
    } catch (e) {
      if (run.current !== id) return;
      setPhase(e instanceof DOMException && e.name === "NotAllowedError" ? "denied" : "error");
      setError(e instanceof Error ? e.message : "Could not start the call.");
      return;
    }
    if (run.current !== id) {
      void call.stop();
      return;
    }
    live.current = call;
    startedAt.current = Date.now();
    setSecondsLeft(call.maxSeconds);
    timer.current = setInterval(() => {
      const left = call.maxSeconds - Math.floor((Date.now() - startedAt.current) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) void stop();
    }, 1000);
    setPhase("live");
  }, [hangUp, judge, onLevel, reset, stop, upsert]);

  const playScenario = useCallback(async (scenario: Scenario): Promise<void> => {
    const id = reset();
    setPhase("playing");
    const voice = scenarioVoice(scenario);
    const sentences = scenarioLines(scenario);
    sentences.forEach((t) => void prefetch(voice, t));
    push({ who: "saathi", text: GREETING });
    await say("saathi", GREETING, onLevel);
    for (const sentence of sentences) {
      if (run.current !== id) return;
      push({ who: "caller", text: sentence });
      await say(voice, sentence, onLevel);
      if ((await judge()) === "scam") return block(id);
    }
    if (run.current !== id) return;
    const closing = CLOSING[analysisRef.current?.verdict ?? "genuine"];
    push({ who: "saathi", text: closing });
    setPhase("ended");
    void say("saathi", closing, onLevel);
  }, [block, judge, onLevel, push, reset]);

  const toggleMute = useCallback(async (): Promise<void> => {
    const call = live.current;
    if (!call) return;
    const next = !muted;
    await call.setMuted(next);
    setMuted(next);
  }, [muted]);

  // Leaving the page hangs up, so the mic and the room never stay open in the background.
  useEffect(() => () => void live.current?.stop(), []);

  return { phase, lines, analysis, savedId, secondsLeft, error, muted, startLive, playScenario, stop, toggleMute };
}
