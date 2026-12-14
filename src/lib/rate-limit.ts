export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Bucket {
  tokens: number;
  updatedAt: number;
}

const DEFAULT_CAPACITY = 12;
const DEFAULT_REFILL_PER_SECOND = 12 / 60;
const MAX_TRACKED_KEYS = 10_000;
const SWEEP_INTERVAL_MS = 60_000;
const IDLE_MS = 10 * 60 * 1000;

const buckets = new Map<string, Bucket>();
let lastSweepAt = 0;

function sweep(now: number): void {
  lastSweepAt = now;
  for (const [key, bucket] of buckets) {
    if (now - bucket.updatedAt > IDLE_MS) buckets.delete(key);
  }
}

function evictOldest(count: number): void {
  let removed = 0;
  for (const key of buckets.keys()) {
    buckets.delete(key);
    removed += 1;
    if (removed >= count) break;
  }
}

/**
 * In-memory token bucket, one per caller. It is per process: a multi-instance
 * deployment gets one bucket per instance, which still bounds abuse well
 * enough to stop a single client from draining a provider key.
 */
export function rateLimit(
  key: string,
  options: {
    capacity?: number;
    refillPerSecond?: number;
    now?: number;
  } = {}
): RateLimitResult {
  const capacity = options.capacity ?? DEFAULT_CAPACITY;
  const refillPerSecond = options.refillPerSecond ?? DEFAULT_REFILL_PER_SECOND;
  const now = options.now ?? Date.now();

  if (now - lastSweepAt > SWEEP_INTERVAL_MS) sweep(now);
  if (buckets.size >= MAX_TRACKED_KEYS && !buckets.has(key)) {
    evictOldest(Math.ceil(MAX_TRACKED_KEYS / 10));
  }

  const existing = buckets.get(key);
  const tokens = existing
    ? Math.min(
        capacity,
        existing.tokens + ((now - existing.updatedAt) / 1000) * refillPerSecond
      )
    : capacity;

  if (tokens < 1) {
    buckets.set(key, { tokens, updatedAt: now });
    const waitSeconds = Math.ceil((1 - tokens) / refillPerSecond);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, waitSeconds),
    };
  }

  buckets.set(key, { tokens: tokens - 1, updatedAt: now });
  return { allowed: true, remaining: Math.floor(tokens - 1), retryAfterSeconds: 0 };
}

/**
 * Identifies the caller from the forwarding chain.
 *
 * The leftmost `X-Forwarded-For` entry is client-controlled, so identity comes
 * from the hop nearest this server: the rightmost entry, which only the
 * closest proxy can append. Set AI_TRUSTED_PROXY_HOPS to the number of proxies
 * in front of the app to read further left, or to 0 when requests reach the
 * server directly and headers cannot be trusted at all.
 */
export function callerKey(req: Request): string {
  const configured = Number(process.env.AI_TRUSTED_PROXY_HOPS ?? "1");
  const hops = Number.isFinite(configured) && configured >= 0 ? Math.floor(configured) : 1;
  if (hops === 0) return "direct";

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const chain = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    if (chain.length > 0) {
      const index = Math.max(0, chain.length - hops);
      return chain[index];
    }
  }

  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

export function resetRateLimits(): void {
  buckets.clear();
  lastSweepAt = 0;
}

export const rateLimitLimits = { capacity: DEFAULT_CAPACITY, maxTrackedKeys: MAX_TRACKED_KEYS };

export function trackedKeyCount(): number {
  return buckets.size;
}
