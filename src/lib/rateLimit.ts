/**
 * Fixed-window rate limiter keyed by client IP.
 * ponytail: per-instance memory; use Redis/Upstash if deployed with >1 instance.
 */
const WINDOW_MS = 60_000;
const MAX_KEYS = 5_000;
const hits = new Map<string, { count: number; start: number; windowMs: number }>();

type Counters = Map<string, { count: number; start: number; windowMs: number }>;
/** Site-wide cost caps live apart from per-client keys, so a flood of clients can never evict them. */
const globals: Counters = new Map();

function prune(now: number): void {
  for (const [key, entry] of hits) {
    if (now - entry.start >= entry.windowMs) hits.delete(key);
  }
  // Still full after pruning (flood of unique clients): evict the oldest client keys (insertion order).
  for (const key of hits.keys()) {
    if (hits.size < MAX_KEYS) break;
    hits.delete(key);
  }
}

function count(table: Counters, key: string, limit: number, now: number, windowMs: number): boolean {
  const entry = table.get(key);
  if (!entry || now - entry.start >= entry.windowMs) {
    table.set(key, { count: 1, start: now, windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

/**
 * Cost-bearing dial counters get their own table: a flood on cheap endpoints cannot evict them.
 * When it is full of live windows, new dials fail closed (only dialling stops, the site stays up).
 */
const dialHits: Counters = new Map();

/** Per-client limit for cheap endpoints. Bounded memory: the oldest client keys go first. */
export function allow(key: string, limit = 30, now = Date.now(), windowMs = WINDOW_MS): boolean {
  if (hits.size >= MAX_KEYS) prune(now);
  return count(hits, key, limit, now, windowMs);
}

/** Per-IP / per-number limit for phone dial-outs; only the dial route calls this. */
export function allowDial(key: string, limit: number, now = Date.now(), windowMs = WINDOW_MS): boolean {
  if (dialHits.size >= MAX_KEYS) {
    for (const [k, e] of dialHits) if (now - e.start >= e.windowMs) dialHits.delete(k);
    if (dialHits.size >= MAX_KEYS && !dialHits.has(key)) return false;
  }
  return count(dialHits, key, limit, now, windowMs);
}

/** Site-wide cap (a fixed, small set of keys such as "dial:all"); never evicted. */
export function allowGlobal(key: string, limit: number, now = Date.now(), windowMs = WINDOW_MS): boolean {
  return count(globals, key, limit, now, windowMs);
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
