"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SCENARIOS } from "@/lib/demoData";
import { useCallSession } from "@/lib/useCallSession";
import { prefetch } from "@/lib/voice";
import { CLOSING, GREETING, scenarioLines, scenarioVoice } from "@/lib/voiceLines";
import { Orb, type OrbPalette } from "./Orb";
import { CallPanel } from "./CallPanel";

interface Slide {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly palette: OrbPalette;
}

const PALETTES: readonly OrbPalette[] = ["dusk", "iris", "sage", "pearl", "mist"];
const BLURB: Record<string, string> = {
  "digital-arrest": "A fake CBI officer threatens arrest and asks for a transfer.",
  "cloned-son": "A cloned voice claims to be her son, hurt and in hospital.",
  "fake-amazon": "A fake refund call that asks for the OTP.",
  "uber-genuine": "A real driver waiting at the gate. Should ring through.",
  "courier-genuine": "A real delivery, prepaid. Nothing to pay.",
};

const SLIDES: readonly Slide[] = [
  { id: "live", title: "Live call", body: "Talk to the real Saathi agent. Try to scam it. Up to 3 minutes, no sign-in.", palette: "ember" },
  ...SCENARIOS.map((s, i) => ({ id: s.id, title: s.title.split(/ — | '/)[0] ?? s.title, body: BLURB[s.id] ?? s.title, palette: PALETTES[i % PALETTES.length] ?? "sage" })),
];

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const wrap = (i: number): number => (i + SLIDES.length) % SLIDES.length;

function PlayIcon({ playing }: { readonly playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" className="ml-1 size-8" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" fill="currentColor" /></svg>
  );
}

function MicIcon({ muted }: { readonly muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      {muted && <path d="M4 4l16 16" />}
    </svg>
  );
}

function Arrow({ dir, onClick }: { readonly dir: "prev" | "next"; readonly onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous agent scenario" : "Next agent scenario"}
      className="grid size-11 shrink-0 place-items-center rounded-full text-2xl text-stone-700 hover:bg-paper"
    >
      <span aria-hidden="true">{dir === "prev" ? "‹" : "›"}</span>
    </button>
  );
}

/** ElevenLabs-style orb carousel: pick a caller, press play, watch Saathi screen the call. */
export function AgentStudio() {
  const [index, setIndex] = useState(0);
  const orb = useRef<HTMLDivElement | null>(null);
  const onLevel = useCallback((l: number) => orb.current?.style.setProperty("--level", l.toFixed(3)), []);
  const session = useCallSession(onLevel);
  const busy = session.phase === "live" || session.phase === "playing" || session.phase === "connecting";
  const current = SLIDES[index] ?? SLIDES[0]!;

  // Warm the voices for the selected caller so playback starts instantly.
  useEffect(() => {
    [GREETING, ...Object.values(CLOSING)].forEach((t) => void prefetch("saathi", t));
    const scenario = SCENARIOS.find((s) => s.id === current.id);
    if (scenario) scenarioLines(scenario).forEach((t) => void prefetch(scenarioVoice(scenario), t));
  }, [current.id]);

  function go(next: number): void {
    if (busy) void session.stop();
    setIndex(wrap(next));
  }

  function toggle(): void {
    if (busy) {
      void session.stop();
      return;
    }
    const scenario = SCENARIOS.find((s) => s.id === current.id);
    void (scenario ? session.playScenario(scenario) : session.startLive());
  }

  return (
    <>
      <div className="rounded-[2rem] bg-paper px-4 pb-8 pt-14">
        <div className="flex items-center justify-center gap-6 sm:gap-12" aria-hidden={false}>
          {[-2, -1, 0, 1, 2].map((offset) => {
            const slide = SLIDES[wrap(index + offset)]!;
            if (offset === 0) {
              return (
                <Orb key={`c-${slide.id}`} palette={slide.palette} size={300} live={busy} orbRef={orb} className="max-sm:!size-56">
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label={busy ? `Stop ${slide.title}` : `Start ${slide.title}`}
                    className="grid size-24 place-items-center rounded-full bg-white text-ink shadow-lg transition-transform hover:scale-105 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ink"
                  >
                    <PlayIcon playing={busy} />
                  </button>
                </Orb>
              );
            }
            const far = Math.abs(offset) === 2;
            return (
              <button
                key={`${offset}-${slide.id}`}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => go(index + offset)}
                className={`${far ? "hidden opacity-40 blur-[1px] lg:block" : "hidden opacity-90 md:block"} transition-opacity hover:opacity-100`}
              >
                <Orb palette={slide.palette} size={far ? 150 : 210} />
              </button>
            );
          })}
        </div>

        <div className="mt-14 grid grid-cols-[1fr_auto_minmax(0,22rem)_auto_1fr] items-start gap-4 text-center">
          <p className="hidden text-lg text-stone-500 md:block">{SLIDES[wrap(index - 1)]!.title}</p>
          <Arrow dir="prev" onClick={() => go(index - 1)} />
          <div aria-live="polite">
            <h2 className="text-2xl font-medium tracking-tight">{current.title}</h2>
            <p className="mt-2 text-[17px] text-muted">{current.body}</p>
            {current.id === "live" && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <p
                  role="timer"
                  aria-label="Time left on this call"
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[17px] font-medium tabular-nums ${
                    session.secondsLeft !== null ? "bg-ink text-white" : "bg-white text-muted ring-1 ring-line"
                  }`}
                >
                  {session.secondsLeft !== null && <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-red-500" />}
                  {clock(session.secondsLeft ?? 180)}
                  <span className="font-normal opacity-70">{session.secondsLeft !== null ? "left" : "max"}</span>
                </p>
                {session.phase === "live" && (
                  <button
                    type="button"
                    onClick={() => void session.toggleMute()}
                    aria-pressed={session.muted}
                    aria-label={session.muted ? "Unmute microphone" : "Mute microphone"}
                    className={`grid size-10 place-items-center rounded-full ring-1 transition-colors ${
                      session.muted ? "bg-red-600 text-white ring-red-600" : "bg-white text-ink ring-line hover:bg-paper"
                    }`}
                  >
                    <MicIcon muted={session.muted} />
                  </button>
                )}
              </div>
            )}
          </div>
          <Arrow dir="next" onClick={() => go(index + 1)} />
          <p className="hidden text-lg text-stone-500 md:block">{SLIDES[wrap(index + 1)]!.title}</p>
        </div>
        <ol className="mt-8 flex justify-center gap-1.5" aria-label="Scenarios">
          {SLIDES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={s.title}
                aria-current={i === index ? "true" : undefined}
                className={`block h-1.5 rounded-full transition-all ${i === index ? "w-10 bg-stone-700" : "w-3 bg-stone-300 hover:bg-stone-400"}`}
              />
            </li>
          ))}
        </ol>
      </div>
      <CallPanel {...session} />
    </>
  );
}
