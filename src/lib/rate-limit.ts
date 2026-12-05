export interface RateLimitOptions {
  /** Requests allowed per window, per key. */
  max: number;
  windowMs: number;
  /** Upper bound on tracked keys so memory cannot grow without limit. */
  maxKeys?: number;
}

export type RateLimitResult =
  { allowed: true } | { allowed: false; retryAfterSeconds: number };

interface Entry {
  count: number;
  resetAt: number;
}

/**
 * Fixed-window in-memory limiter.
 *
 * Honest limits: state lives in one server instance. On serverless hosting
 * each warm instance counts separately, so this is spam friction for a
 * portfolio contact form, not a strict guarantee. It needs no external
 * service. If stricter limiting is ever required, swap this module's
 * implementation behind the same `check` interface.
 */
export function createRateLimiter({
  max,
  windowMs,
  maxKeys = 1000,
}: RateLimitOptions) {
  const entries = new Map<string, Entry>();

  function prune(now: number) {
    for (const [key, entry] of entries) {
      if (entry.resetAt <= now) entries.delete(key);
    }
    // Still over capacity: drop oldest-inserted keys first.
    while (entries.size >= maxKeys) {
      const oldest = entries.keys().next().value;
      if (oldest === undefined) break;
      entries.delete(oldest);
    }
  }

  return {
    check(key: string, now: number = Date.now()): RateLimitResult {
      const existing = entries.get(key);

      if (existing && existing.resetAt > now) {
        if (existing.count >= max) {
          return {
            allowed: false,
            retryAfterSeconds: Math.max(
              1,
              Math.ceil((existing.resetAt - now) / 1000),
            ),
          };
        }
        existing.count += 1;
        return { allowed: true };
      }

      if (entries.size >= maxKeys) prune(now);
      entries.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true };
    },
    get size() {
      return entries.size;
    },
  };
}
