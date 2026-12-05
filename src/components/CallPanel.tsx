import Link from "next/link";
import type { Analysis } from "@/lib/stageTracker";
import type { TranscriptLine } from "@/lib/recordings";
import type { Phase } from "@/lib/useCallSession";
import { StageBar } from "./StageBar";
import { VerdictBadge } from "./VerdictBadge";

interface CallPanelProps {
  readonly phase: Phase;
  readonly lines: readonly TranscriptLine[];
  readonly analysis: Analysis | null;
  readonly savedId: string | null;
  readonly secondsLeft: number | null;
  readonly error: string;
}

const STATUS: Record<Phase, string> = {
  idle: "Press play to start a call",
  connecting: "Calling Saathi…",
  live: "Live with Saathi · recording",
  playing: "Playing a demo call",
  ended: "Call ended",
  blocked: "Call ended by Saathi",
  unsupported: "Live voice needs Chrome or Edge. Pick a demo scenario instead.",
  denied: "Microphone blocked. Allow it in the address bar, or pick a demo scenario.",
  error: "Could not reach the agent. Pick a demo scenario instead.",
};

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Transcript on the left, the Scam Stage Tracker's live verdict on the right. */
export function CallPanel({ phase, lines, analysis, savedId, secondsLeft, error }: CallPanelProps) {
  return (
    <section aria-labelledby="call-title" className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-3xl border border-line p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="call-title" className="text-lg font-medium">Transcript</h2>
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            {phase === "live" && <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-red-600" />}
            {(phase === "error" && error) || STATUS[phase]}
            {secondsLeft !== null && <span className="tabular-nums text-ink">· {clock(secondsLeft)} left</span>}
          </p>
        </div>
        <ol className="mt-5 flex max-h-96 min-h-40 flex-col gap-3 overflow-y-auto" aria-live="polite">
          {lines.length === 0 && (
            <li className="text-muted">{phase === "idle" ? "Live calls last up to 3 minutes. No sign-in needed." : "Waiting for the caller…"}</li>
          )}
          {lines.map((l, i) => (
            <li key={`${i}-${l.text}`} className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[16px] ${l.who === "saathi" ? "self-start bg-paper" : "self-end bg-ink text-white"}`}>
              <span className="sr-only">{l.who === "saathi" ? "Saathi: " : "Caller: "}</span>
              {l.text}
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-5 rounded-3xl border border-line p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Scam Stage Tracker</h2>
          {analysis && <VerdictBadge verdict={analysis.verdict} />}
        </div>
        <StageBar reached={analysis?.stagesReached ?? []} />
        {phase === "blocked" && (
          <p role="alert" className="rounded-2xl bg-red-50 p-4 text-[16px] font-medium text-red-900">
            Kamla ji never heard this caller. The family has been alerted.
          </p>
        )}
        {analysis && analysis.reasons.length > 0 ? (
          <ul className="flex flex-col gap-2 text-[16px] text-stone-700">
            {analysis.reasons.map((r) => (
              <li key={r} className="flex gap-2"><span aria-hidden="true" className="text-muted">—</span>{r}</li>
            ))}
          </ul>
        ) : (
          <p className="text-[16px] text-muted">Every caller sentence is checked the moment it ends. Rules decide, not AI guesses.</p>
        )}
        {savedId && (
          <Link href="/recordings" className="mt-auto inline-flex items-center justify-between rounded-2xl bg-paper px-4 py-3 text-[16px] hover:bg-stone-200/60">
            Recording saved on this device <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </section>
  );
}
