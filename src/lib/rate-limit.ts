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

const buckets = new Map<string, Bucket>();

function sweep(now: number): void {
  const idleMs = 10 * 60 * 1000;
  for (const [key, bucket] of buckets) {
    if (now - bucket.updatedAt > idleMs) buckets.delete(key);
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

  if (buckets.size > MAX_TRACKED_KEYS) sweep(now);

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

export function callerKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

export function resetRateLimits(): void {
  buckets.clear();
}
