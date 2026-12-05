/**
 * Fixed-window rate limiter keyed by client IP.
 * ponytail: per-instance memory; use Redis/Upstash if deployed with >1 instance.
 */
const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;
const hits = new Map<string, { count: number; start: number; windowMs: number }>();

function prune(now: number): void {
  for (const [key, entry] of hits) {
    if (now - entry.start >= entry.windowMs) hits.delete(key);
  }
  // Still full after pruning (flood of unique keys): evict the oldest keys (Map keeps insertion order).
  for (const key of hits.keys()) {
    if (hits.size < MAX_KEYS) break;
    hits.delete(key);
  }
}

export function allow(key: string, limit = 30, now = Date.now(), windowMs = WINDOW_MS): boolean {
  if (hits.size >= MAX_KEYS) prune(now);
  const entry = hits.get(key);
  if (!entry || now - entry.start >= entry.windowMs) {
    hits.set(key, { count: 1, start: now, windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

/**
 * Client IP from the hosting platform's trusted header. On Vercel and Cloud Run the edge overwrites
 * x-real-ip / appends the right-most X-Forwarded-For hop, so those are platform-set. The left-most
 * X-Forwarded-For entry is client-controlled and is never used.
 */
export function clientKey(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = headers.get("x-forwarded-for")?.split(",").map((h) => h.trim()).filter(Boolean) ?? [];
  return hops.at(-1) ?? "local";
}
