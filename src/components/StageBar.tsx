import { STAGE_ORDER, type Stage } from "@/lib/scamRules";

const LABELS: Record<Stage, string> = {
  authority: "Authority",
  fear: "Fear",
  isolation: "Isolation",
  payment: "Payment",
};

/** Visualises how far the scam script got: Authority → Fear → Isolation → Payment. */
export function StageBar({ reached }: { readonly reached: readonly Stage[] }) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Scam stages reached">
      {STAGE_ORDER.map((stage, i) => {
        const hit = reached.includes(stage);
        return (
          <li
            key={stage}
            className={`rounded-md border-2 px-3 py-1 text-base font-semibold ${
              hit ? "border-red-700 bg-red-50 text-red-800" : "border-slate-300 text-slate-600"
            }`}
          >
            <span className="sr-only">{hit ? "Reached: " : "Not reached: "}</span>
            {i + 1}. {LABELS[stage]}
          </li>
        );
      })}
    </ol>
  );
}
