"use client";

import { useEffect, useState } from "react";
import type { ScreenedCall } from "@/lib/callStore";
import { Orb, type OrbPalette } from "./Orb";
import { VerdictBadge } from "./VerdictBadge";
import { StageBar } from "./StageBar";

const POLL_MS = 3000;
const PALETTE: Record<ScreenedCall["analysis"]["verdict"], OrbPalette> = { scam: "dusk", suspicious: "ember", genuine: "sage" };

function upis(c: ScreenedCall): string[] {
  return c.analysis.indicators.filter((i) => i.kind === "upi").map((i) => i.value);
}

/** Family dashboard: every call Saathi answered, refreshed live. */
export function CallFeed() {
  const [calls, setCalls] = useState<readonly ScreenedCall[] | null>(null);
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

  const list = calls ?? [];
  const stats = [
    { label: "Calls answered", value: list.length },
    { label: "Scams blocked", value: list.filter((c) => c.analysis.verdict === "scam").length },
    { label: "Need a call-back", value: list.filter((c) => c.analysis.verdict === "suspicious").length },
    { label: "Scammer UPI IDs captured", value: new Set(list.flatMap(upis)).size },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white p-6">
            <dt className="text-[15px] text-muted">{s.label}</dt>
            <dd className="mt-2 font-serif text-5xl tracking-tight">{calls ? s.value : "–"}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="feed-title" className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="feed-title" className="text-2xl font-medium tracking-tight">Screened calls</h2>
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <span aria-hidden="true" className={`size-2 rounded-full ${offline ? "bg-amber-500" : "bg-emerald-500"}`} />
            {offline ? "Reconnecting…" : "Live"}
          </p>
        </div>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {list.map((c) => (
            <li key={c.id} className="grid gap-4 py-5 md:grid-cols-[auto_1fr_16rem_auto] md:items-center">
              <Orb palette={PALETTE[c.analysis.verdict]} size={44} />
              <div className="min-w-0">
                <p className="text-lg font-medium">{c.claimedIdentity}</p>
                <p className="text-[16px] text-stone-700">{c.summary}</p>
                <p className="mt-1 text-sm text-muted">
                  {c.caller} · {new Date(c.receivedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  {c.source === "phone" ? " · phone call" : ""}
                </p>
                {upis(c).length > 0 && (
                  <p className="mt-1 text-sm font-medium text-red-800">UPI captured: {upis(c).join(", ")}</p>
                )}
              </div>
              <StageBar reached={c.analysis.stagesReached} />
              <div className="md:justify-self-end"><VerdictBadge verdict={c.analysis.verdict} /></div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
