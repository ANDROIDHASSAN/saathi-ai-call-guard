/**
 * Deterministic extraction of payment destinations and identifiers from a transcript.
 * Pure functions: no I/O, no model calls.
 */

export type IndicatorKind = "upi" | "phone" | "account" | "ifsc" | "url" | "amount";

export interface Indicator {
  readonly kind: IndicatorKind;
  readonly value: string;
}

/** UPI handle: name@psp. The lookahead rejects emails such as name@bank.com. */
const UPI = /\b[a-z0-9][a-z0-9._-]{1,63}@[a-z][a-z0-9]{1,31}(?![a-z0-9]|\.[a-z])/gi;
const PHONE = /(?:\+91[\s-]?|\b0)?\b[6-9]\d{4}[\s-]?\d{5}\b/g;
const IFSC = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;
const ACCOUNT = /\b(?:a\/c|account(?:\s+(?:no|number))?)[\s.:#-]*(\d[\d\s-]{7,20}\d)/gi;
const URL_RE = /\bhttps?:\/\/[^\s"'<>]+/gi;
const AMOUNT = /(?:₹|rs\.?|inr)\s?([\d,]+(?:\.\d{1,2})?)|\b([\d,]{3,})\s?(?:rupees|rs)\b/gi;

const digitsOnly = (s: string): string => s.replace(/\D/g, "");

function unique(items: readonly Indicator[]): Indicator[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    const key = `${i.kind}:${i.value}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function extractUpiIds(text: string): string[] {
  return [...text.matchAll(UPI)].map((m) => m[0].toLowerCase());
}

export function extractPhones(text: string): string[] {
  return [...text.matchAll(PHONE)].map((m) => digitsOnly(m[0]).slice(-10));
}

export function extractIndicators(text: string): Indicator[] {
  const found: Indicator[] = [
    ...extractUpiIds(text).map((value) => ({ kind: "upi" as const, value })),
    ...extractPhones(text).map((value) => ({ kind: "phone" as const, value })),
    ...[...text.matchAll(IFSC)].map((m) => ({ kind: "ifsc" as const, value: m[0] })),
    ...[...text.matchAll(ACCOUNT)].flatMap((m) =>
      m[1] ? [{ kind: "account" as const, value: digitsOnly(m[1]) }] : [],
    ),
    ...[...text.matchAll(URL_RE)].map((m) => ({ kind: "url" as const, value: m[0] })),
    ...[...text.matchAll(AMOUNT)].flatMap((m) => {
      const raw = m[1] ?? m[2];
      return raw ? [{ kind: "amount" as const, value: raw.replace(/,/g, "") }] : [];
    }),
  ];
  return unique(found);
}

/** Masks a value for display/logging: keeps the last 4 characters. */
export function mask(value: string): string {
  if (value.length <= 4) return "****";
  return `${"•".repeat(Math.min(value.length - 4, 8))}${value.slice(-4)}`;
}
