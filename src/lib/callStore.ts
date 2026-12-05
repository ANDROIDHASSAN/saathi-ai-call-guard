/**
 * Screened-call log. In-memory by design for the prototype (no PII persisted).
 * ponytail: single-instance memory store; swap for Firestore when running >1 instance.
 */
import { DEMO_CALLS } from "./demoData";
import type { Analysis } from "./stageTracker";
import { mask, type Indicator } from "./extractors";

export interface ScreenedCall {
  readonly id: string;
  readonly receivedAt: string;
  /** Masked caller number, e.g. ••••••3210 */
  readonly caller: string;
  readonly claimedIdentity: string;
  readonly summary: string;
  readonly analysis: Analysis;
  readonly source: "phone" | "web" | "demo";
}

const MAX_CALLS = 200;
const calls: ScreenedCall[] = [];

/** Kinds that identify a scammer's payment destination and are safe to show and match. */
const SEARCHABLE: ReadonlySet<Indicator["kind"]> = new Set(["upi", "url"]);

/** Keeps UPI IDs and links readable; masks phones, accounts, IFSC and amounts (they may be the victim's). */
export function sanitiseIndicators(indicators: readonly Indicator[]): Indicator[] {
  return indicators.map((i) => (SEARCHABLE.has(i.kind) ? i : { kind: i.kind, value: mask(i.value) }));
}

function withSafeIndicators(call: ScreenedCall): ScreenedCall {
  return { ...call, analysis: { ...call.analysis, indicators: sanitiseIndicators(call.analysis.indicators) } };
}

export function addCall(call: ScreenedCall): void {
  calls.unshift(withSafeIndicators(call));
  if (calls.length > MAX_CALLS) calls.length = MAX_CALLS;
}

calls.push(...DEMO_CALLS.map(withSafeIndicators));

export function listCalls(): readonly ScreenedCall[] {
  return calls;
}

/** Returns blocked calls in which a scammer gave this UPI ID or link. Other kinds are never matched. */
export function findIndicator(value: string): ScreenedCall[] {
  const needle = value.trim().toLowerCase();
  if (needle.length < 4) return [];
  return calls.filter(
    (c) =>
      c.analysis.verdict !== "genuine" &&
      c.analysis.indicators.some((i) => SEARCHABLE.has(i.kind) && i.value.toLowerCase() === needle),
  );
}
