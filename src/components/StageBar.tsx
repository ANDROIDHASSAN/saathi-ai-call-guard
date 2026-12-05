import { STAGE_ORDER, type Stage } from "@/lib/scamRules";

const LABELS: Record<Stage, string> = {
  authority: "Authority",
  fear: "Fear",
  isolation: "Isolation",
  payment: "Payment",
};

/** How far the scam script got: Authority → Fear → Isolation → Payment. */
export function StageBar({ reached }: { readonly reached: readonly Stage[] }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label="Scam stages reached">
      {STAGE_ORDER.map((stage) => {
        const hit = reached.includes(stage);
        return (
          <li key={stage} className="flex flex-col gap-1.5">
            <span aria-hidden="true" className={`h-1.5 rounded-full ${hit ? "bg-red-600" : "bg-stone-200"}`} />
            <span className={`text-[13px] ${hit ? "font-medium text-red-800" : "text-muted"}`}>
              <span className="sr-only">{hit ? "Reached: " : "Not reached: "}</span>
              {LABELS[stage]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
