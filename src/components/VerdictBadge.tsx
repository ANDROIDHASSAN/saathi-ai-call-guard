import type { Verdict } from "@/lib/stageTracker";

const STYLES: Record<Verdict, { label: string; className: string; icon: string }> = {
  scam: { label: "SCAM — blocked", className: "bg-red-700 text-white", icon: "⛔" },
  suspicious: { label: "Suspicious — verify", className: "bg-amber-300 text-black", icon: "⚠️" },
  genuine: { label: "Looks genuine", className: "bg-green-700 text-white", icon: "✅" },
};

export function VerdictBadge({ verdict }: { readonly verdict: Verdict }) {
  const s = STYLES[verdict];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1 text-lg font-bold ${s.className}`}>
      <span aria-hidden="true">{s.icon}</span>
      {s.label}
    </span>
  );
}
