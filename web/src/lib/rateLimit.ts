/**
 * Fixed-window rate limiter keyed by client id.
 * ponytail: per-instance memory; use Redis/Upstash if deployed with >1 instance.
 */
const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; start: number }>();

export function allow(key: string, limit = 30, now = Date.now()): boolean {
  const entry = hits.get(key);
  if (!entry || now - entry.start >= WINDOW_MS) {
    hits.set(key, { count: 1, start: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export function clientKey(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
