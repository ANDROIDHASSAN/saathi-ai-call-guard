/**
 * Screened-call log. In-memory by design for the prototype (no PII persisted).
 * ponytail: single-instance memory store; swap for Firestore when running >1 instance.
 */
import { DEMO_CALLS } from "./demoData";
import type { Analysis } from "./stageTracker";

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
const calls: ScreenedCall[] = [...DEMO_CALLS];

export function addCall(call: ScreenedCall): void {
  calls.unshift(call);
  if (calls.length > MAX_CALLS) calls.length = MAX_CALLS;
}

export function listCalls(): readonly ScreenedCall[] {
  return calls;
}

/** Returns calls where a scammer gave this payment destination or number. */
export function findIndicator(value: string): ScreenedCall[] {
  const needle = value.trim().toLowerCase();
  if (needle.length < 4) return [];
  return calls.filter(
    (c) =>
      c.analysis.verdict !== "genuine" &&
      c.analysis.indicators.some((i) => i.value.toLowerCase() === needle),
  );
}
