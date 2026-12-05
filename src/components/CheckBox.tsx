"use client";

import { useState } from "react";
import type { Analysis, Verdict } from "@/lib/stageTracker";
import { VerdictBadge } from "./VerdictBadge";
import { StageBar } from "./StageBar";

interface CheckResult {
  readonly verdict: Verdict;
  readonly analysis: Analysis;
  readonly knownScams: { value: string; claimedIdentity: string }[];
}

const NEXT_STEP: Record<Verdict, string> = {
  scam: "Do not pay. Hang up. If money was already sent, call 1930 now.",
  suspicious: "Pause. Hang up and call the person or bank back on a number you already have.",
  genuine: "No scam pattern found. Still, never share an OTP or PIN with anyone.",
};

export function CheckBox() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const body: unknown = await res.json();
      if (!res.ok) {
        setError((body as { error?: string }).error ?? "Something went wrong.");
        setResult(null);
      } else {
        setResult(body as CheckResult);
      }
    } catch {
      setError("Could not reach Saathi. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Check a UPI ID, number or message" className="rounded-3xl bg-paper p-6 sm:p-8">
      <form onSubmit={check} className="flex flex-col gap-3">
        <label htmlFor="check-text" className="text-lg font-medium">UPI ID, number or message</label>
        <textarea
          id="check-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          className="rounded-2xl border border-stone-300 bg-white p-4 text-lg focus:outline-none focus:ring-4 focus:ring-stone-300"
          placeholder="e.g. rbi.verify@okaxis"
        />
        <button
          type="submit"
          disabled={busy || text.trim().length < 3}
          className="min-h-12 self-start rounded-full bg-ink px-7 text-lg font-medium text-white hover:bg-stone-800 disabled:opacity-40"
        >
          {busy ? "Checking…" : "Check now"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 text-[16px] font-medium text-red-800">{error}</p>}
      {result && (
        <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-white p-6" aria-live="polite">
          <VerdictBadge verdict={result.verdict} />
          {result.knownScams.map((k) => (
            <p key={k.value} className="text-[16px] font-medium text-red-800">
              {k.value} was given by a scammer posing as &ldquo;{k.claimedIdentity}&rdquo; on a call Saathi blocked.
            </p>
          ))}
          <p className="text-xl font-medium tracking-tight">{NEXT_STEP[result.verdict]}</p>
          <StageBar reached={result.analysis.stagesReached} />
          <ul className="list-disc pl-5 text-[16px] text-stone-700">
            {result.analysis.reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
