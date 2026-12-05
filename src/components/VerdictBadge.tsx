import type { Verdict } from "@/lib/stageTracker";

const STYLES: Record<Verdict, { label: string; className: string; dot: string }> = {
  scam: { label: "Scam · blocked", className: "bg-red-50 text-red-800 ring-red-200", dot: "bg-red-600" },
  suspicious: { label: "Suspicious · verify", className: "bg-amber-50 text-amber-900 ring-amber-200", dot: "bg-amber-500" },
  genuine: { label: "Looks genuine", className: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-600" },
};

export function VerdictBadge({ verdict }: { readonly verdict: Verdict }) {
  const s = STYLES[verdict];
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium ring-1 ${s.className}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
