"use client";

import { useEffect, useState } from "react";
import type { ScreenedCall } from "@/lib/callStore";
import { VerdictBadge } from "./VerdictBadge";
import { StageBar } from "./StageBar";

const POLL_MS = 3000;

/** Family dashboard: every call Saathi answered, refreshed live. */
export function CallFeed() {
  const [calls, setCalls] = useState<readonly ScreenedCall[]>([]);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let active = true;
    async function load(): Promise<void> {
      try {
        const res = await fetch("/api/calls", { cache: "no-store" });
        const body = (await res.json()) as { calls: ScreenedCall[] };
        if (active) {
          setCalls(body.calls);
          setOffline(false);
        }
      } catch {
        if (active) setOffline(true);
      }
    }
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <section aria-labelledby="feed-title" className="rounded-2xl border-2 border-slate-300 bg-white p-6">
      <h2 id="feed-title" className="text-2xl font-bold">Calls Saathi answered for Kamla Devi</h2>
      <p className="mt-1 text-lg text-slate-700">Updates live. Family numbers always ring through and are never screened.</p>
      {offline && <p role="status" className="mt-3 text-lg text-amber-800">Reconnecting…</p>}
      <ul className="mt-4 flex flex-col gap-4">
        {calls.map((c) => (
          <li key={c.id} className="rounded-xl border border-slate-300 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xl font-bold">{c.claimedIdentity}</p>
              <VerdictBadge verdict={c.analysis.verdict} />
            </div>
            <p className="mt-1 text-base text-slate-700">
              From {c.caller} · {new Date(c.receivedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              {c.source === "phone" ? " · live phone call" : ""}
            </p>
            <p className="mt-2 text-lg">{c.summary}</p>
            <div className="mt-3"><StageBar reached={c.analysis.stagesReached} /></div>
            {c.analysis.indicators.some((i) => i.kind === "upi") && (
              <p className="mt-3 text-lg font-semibold text-red-800">
                Scammer&apos;s UPI ID captured: {c.analysis.indicators.filter((i) => i.kind === "upi").map((i) => i.value).join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
