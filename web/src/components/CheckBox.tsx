"use client";

import { useState } from "react";
import type { Analysis, Verdict } from "@/lib/stageTracker";
import { VerdictBadge } from "./VerdictBadge";
import { StageBar } from "./StageBar";

interface CheckResult {
  readonly verdict: Verdict;
  readonly analysis: Analysis;
  readonly knownScams: { value: string; claimedIdentity: string; receivedAt: string }[];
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
    <section aria-labelledby="check-title" className="rounded-2xl border-2 border-slate-300 bg-white p-6">
      <h2 id="check-title" className="text-2xl font-bold">Check before you pay</h2>
      <p className="mt-1 text-lg text-slate-700">
        Someone asking you to pay? Paste their UPI ID, phone number or message.
      </p>
      <form onSubmit={check} className="mt-4 flex flex-col gap-3">
        <label htmlFor="check-text" className="text-lg font-semibold">UPI ID, number or message</label>
        <textarea
          id="check-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          className="rounded-lg border-2 border-slate-400 p-3 text-lg focus:outline-none focus:ring-4 focus:ring-blue-400"
          placeholder="e.g. rbi.verify@okaxis"
        />
        <button
          type="submit"
          disabled={busy || text.trim().length < 3}
          className="min-h-12 rounded-lg bg-blue-800 px-6 text-xl font-bold text-white disabled:opacity-50"
        >
          {busy ? "Checking…" : "Check now"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 text-lg font-semibold text-red-800">{error}</p>}
      {result && (
        <div className="mt-5 flex flex-col gap-3" aria-live="polite">
          <VerdictBadge verdict={result.verdict} />
          {result.knownScams.map((k) => (
            <p key={`${k.value}-${k.receivedAt}`} className="text-lg font-semibold text-red-800">
              {k.value} was given by a scammer posing as &ldquo;{k.claimedIdentity}&rdquo; on a call Saathi blocked.
            </p>
          ))}
          <p className="text-xl font-bold">{NEXT_STEP[result.verdict]}</p>
          <StageBar reached={result.analysis.stagesReached} />
          <ul className="list-disc pl-6 text-lg">
            {result.analysis.reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
