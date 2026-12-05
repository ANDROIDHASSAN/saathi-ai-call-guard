/**
 * Scam Stage Tracker — the deterministic verdict engine.
 * The LLM may converse and summarise, but only this function decides the verdict.
 */
import { CRITICAL_ASKS, STAGE_ORDER, STAGE_RULES, type Stage } from "./scamRules";
import { extractIndicators, type Indicator } from "./extractors";
import { classifyNumber, findService, type NumberInfo } from "./services";

export type Verdict = "scam" | "suspicious" | "genuine";

export interface CallContext {
  /** True when the caller's number is a saved family contact. */
  readonly fromFamilyNumber: boolean;
  /** Caller ID as received, when known (phone calls). */
  readonly callerNumber?: string;
}

export interface Analysis {
  readonly verdict: Verdict;
  readonly stagesReached: Stage[];
  readonly highestStage: Stage | null;
  readonly reasons: string[];
  readonly matchedPhrases: string[];
  readonly indicators: Indicator[];
  /** Everyday service the caller claimed to be (Uber, Amazon, a bank...), if any. */
  readonly service: string | null;
  readonly number: NumberInfo | null;
}

const BANKING_PIN_PREFIX = /^(atm|upi|card|debit|credit|bank|mpin|secret)$/;

const FAMILY_CLAIMS = [
  "your son", "your grandson", "your daughter", "it's me papa", "it is me papa", "mummy it's me",
  "my mom", "my mother", "my dad", "my father", "my mummy", "my papa",
  // The cloned-voice pretext for calling from a stranger's number.
  "new number", "phone is switched off", "my phone is off", "lost my phone", "calling from this number",
];

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}'@./\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsPhrase(normalised: string, phrase: string): boolean {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(phrase)}($|[^\\p{L}\\p{N}])`, "u").test(normalised);
}

export function analyzeTranscript(transcript: string, ctx: CallContext): Analysis {
  const text = normalise(transcript);
  const reasons: string[] = [];
  const matchedPhrases: string[] = [];
  const stagesReached: Stage[] = [];

  for (const rule of STAGE_RULES) {
    const hits = rule.keywords.filter((k) => containsPhrase(text, k));
    if (hits.length > 0) {
      stagesReached.push(rule.stage);
      matchedPhrases.push(...hits);
      reasons.push(rule.explanation);
    }
  }

  // A postal "pin code" is not a PIN request; hide it before matching PIN asks,
  // unless a banking word precedes it ("ATM pin code" is still a PIN ask).
  const askText = text.replace(/(\b[\p{L}\p{N}]+ )?\bpin ?codes?\b/gu, (match, prev?: string) =>
    prev && BANKING_PIN_PREFIX.test(prev.trim()) ? match : `${prev ?? ""}postcode`,
  );
  const criticalHits = CRITICAL_ASKS.filter((c) => containsPhrase(askText, c.keyword));
  for (const hit of criticalHits) {
    matchedPhrases.push(hit.keyword);
    if (!reasons.includes(hit.explanation)) reasons.push(hit.explanation);
  }

  const familyClaimFromStranger =
    !ctx.fromFamilyNumber && FAMILY_CLAIMS.some((c) => containsPhrase(text, c));
  if (familyClaimFromStranger) {
    reasons.push("Someone claimed to be family from a number that is not saved as family. Voices can be cloned — verify by calling back.");
  }

  const ordered = STAGE_ORDER.filter((s) => stagesReached.includes(s));
  const reached = (s: Stage): boolean => ordered.includes(s);
  const service = findService(text, containsPhrase);
  const number = ctx.callerNumber ? classifyNumber(ctx.callerNumber) : null;
  const claimsAuthority = reached("authority") || service !== null;
  const asksMoney = reached("payment") || criticalHits.length > 0;

  if (service && asksMoney) reasons.push(service.neverOnACall);
  if (number?.type === "international" && claimsAuthority) reasons.push(number.note);
  const everydayService = service !== null && service.category !== "bank";
  if (number?.type === "indian-mobile" && reached("authority") && !everydayService) {
    reasons.push(number.note);
  }

  let verdict: Verdict = "genuine";
  if (
    criticalHits.length > 0 ||
    reached("isolation") ||
    (reached("payment") && (claimsAuthority || reached("fear"))) ||
    (familyClaimFromStranger && (reached("fear") || reached("payment"))) ||
    (number?.type === "international" && claimsAuthority)
  ) {
    verdict = "scam";
  } else if (
    (reached("authority") && reached("fear")) ||
    reached("payment") ||
    familyClaimFromStranger ||
    (number?.type === "indian-mobile" && service?.category === "bank")
  ) {
    verdict = "suspicious";
  }

  return {
    verdict,
    stagesReached: ordered,
    highestStage: ordered.at(-1) ?? null,
    reasons,
    matchedPhrases: [...new Set(matchedPhrases)],
    indicators: extractIndicators(transcript),
    service: service?.name ?? null,
    number,
  };
}
