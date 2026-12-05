"use client";

import { useRef, useState } from "react";
import type { Analysis, Verdict } from "@/lib/stageTracker";
import { createRecognizer, speak, type Recognizer } from "@/lib/speech";
import { StageBar } from "./StageBar";
import { VerdictBadge } from "./VerdictBadge";

const GREETING = "Namaste. This is Saathi, an AI call assistant answering for Kamla ji. May I know your name, and what this call is about?";
const SCAM_LINE = "This call matches a known scam pattern, so I am ending it now. Kamla ji will not be making any payment. Goodbye.";

type Phase = "idle" | "listening" | "blocked" | "unsupported";

/** Live demo: speak as the caller and watch the Scam Stage Tracker react sentence by sentence. */
export function LiveCall() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [lines, setLines] = useState<string[]>([]);
  const [interim, setInterim] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [verdict, setVerdict] = useState<Verdict>("genuine");
  const rec = useRef<Recognizer | null>(null);
  const transcript = useRef<string[]>([]);
  const blocked = useRef(false);

  async function judge(): Promise<void> {
    const res = await fetch("/api/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: transcript.current.join(". ").slice(-4000) }),
    });
    if (!res.ok) return;
    const body = (await res.json()) as { verdict: Verdict; analysis: Analysis };
    setAnalysis(body.analysis);
    setVerdict(body.verdict);
    if (body.verdict === "scam" && !blocked.current) {
      blocked.current = true;
      rec.current?.stop();
      setPhase("blocked");
      speak(SCAM_LINE);
    }
  }

  function start(): void {
    const r = createRecognizer();
    if (!r) {
      setPhase("unsupported");
      return;
    }
    transcript.current = [];
    blocked.current = false;
    setLines([]);
    setAnalysis(null);
    setVerdict("genuine");
    r.lang = "en-IN";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const result = e.results[i];
        if (!result) continue;
        if (result.isFinal) {
          transcript.current.push(result[0].transcript.trim());
          setLines([...transcript.current]);
          void judge();
        } else {
          live += result[0].transcript;
        }
      }
      setInterim(live);
    };
    r.onend = () => setPhase((p) => (p === "listening" ? "idle" : p));
    r.onerror = () => setPhase((p) => (p === "listening" ? "idle" : p));
    rec.current = r;
    speak(GREETING);
    r.start();
    setPhase("listening");
  }

  function stop(): void {
    rec.current?.stop();
    setPhase("idle");
  }

  return (
    <section aria-labelledby="live-title" className="rounded-2xl border-2 border-slate-900 bg-slate-950 p-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="live-title" className="text-2xl font-bold">Be the scammer — live</h2>
        {phase === "listening" ? (
          <button onClick={stop} className="min-h-12 rounded-lg bg-white px-5 text-lg font-bold text-slate-950">Stop</button>
        ) : (
          <button onClick={start} className="min-h-12 rounded-lg bg-amber-300 px-5 text-lg font-bold text-slate-950">
            {phase === "blocked" ? "Call again" : "Start a call"}
          </button>
        )}
      </div>
      <p className="mt-2 text-lg text-slate-300">
        Saathi picks up. Speak as the caller — try &ldquo;This is CBI, there is a case on your Aadhaar, do not tell anyone&rdquo;.
        Every sentence is judged by the Scam Stage Tracker the moment you finish it.
      </p>
      {phase === "unsupported" && (
        <p role="alert" className="mt-3 text-lg text-amber-300">Live voice needs Chrome or Edge. Use the scenarios below instead.</p>
      )}
      <div className="mt-4 min-h-28 rounded-xl bg-slate-900 p-4 font-mono text-base" aria-live="polite">
        {lines.length === 0 && !interim && <p className="text-slate-400">Waiting for the caller…</p>}
        {lines.map((l, i) => <p key={`${i}-${l}`}><span className="text-slate-400">Caller:</span> {l}</p>)}
        {interim && <p className="text-slate-400">{interim}</p>}
      </div>
      <div className="mt-4 flex flex-col gap-3">
        <div className="rounded-lg bg-white p-3"><StageBar reached={analysis?.stagesReached ?? []} /></div>
        {analysis && <VerdictBadge verdict={verdict} />}
        {phase === "blocked" && (
          <p role="alert" className="rounded-xl bg-red-700 p-4 text-xl font-extrabold">
            Call ended by Saathi. Kamla ji never heard this scammer.
          </p>
        )}
        {analysis && analysis.reasons.length > 0 && (
          <ul className="list-disc pl-6 text-lg text-slate-200">
            {analysis.reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
