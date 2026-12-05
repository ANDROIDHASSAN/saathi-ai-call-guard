/**
 * Fixed-window rate limiter keyed by client IP.
 * ponytail: per-instance memory; use Redis/Upstash if deployed with >1 instance.
 */
const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;
const hits = new Map<string, { count: number; start: number }>();

function prune(now: number): void {
  for (const [key, entry] of hits) {
    if (now - entry.start >= WINDOW_MS) hits.delete(key);
  }
  // Still full after pruning (flood of unique keys): start over rather than grow without bound.
  if (hits.size >= MAX_KEYS) hits.clear();
}

export function allow(key: string, limit = 30, now = Date.now()): boolean {
  if (hits.size >= MAX_KEYS) prune(now);
  const entry = hits.get(key);
  if (!entry || now - entry.start >= WINDOW_MS) {
    hits.set(key, { count: 1, start: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

/**
 * Client IP from the hosting platform's trusted header. The left-most X-Forwarded-For entry is
 * client-controlled, so we use the platform-set x-real-ip, else the right-most (proxy-added) hop.
 */
export function clientKey(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = headers.get("x-forwarded-for")?.split(",").map((h) => h.trim()).filter(Boolean) ?? [];
  return hops.at(-1) ?? "local";
}
