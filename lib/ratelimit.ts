import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const GRADES_PER_HOUR = 10;

// Lazily created — avoids crashing at import time if env vars are missing.
let ratelimiter: Ratelimit | null = null;

function getRatelimiter(): Ratelimit | null {
  if (ratelimiter) return ratelimiter;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  ratelimiter = new Ratelimit({
    redis: new Redis({ url, token }),
    // Sliding window: each request consumes 1 token from a rolling 1-hour window.
    // Unlike fixed windows, this prevents bursting at window boundaries.
    limiter: Ratelimit.slidingWindow(GRADES_PER_HOUR, "1 h"),
    prefix: "hc:rl:grade",
    analytics: false,
  });

  return ratelimiter;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Milliseconds until the oldest token in the window expires. */
  resetInMs: number;
}

/**
 * Check whether `userId` is within the grading rate limit.
 * Fails open: if Redis is unavailable, the request is allowed through
 * so a Redis outage never blocks users from using the app.
 */
export async function checkGradeRateLimit(
  userId: string
): Promise<RateLimitResult> {
  const limiter = getRatelimiter();

  // Fail open — no Redis config or client creation failed.
  if (!limiter) return { allowed: true, resetInMs: 0 };

  try {
    const result = await limiter.limit(userId);
    return {
      allowed: result.success,
      // reset is a Unix timestamp (ms). Convert to a relative duration.
      resetInMs: Math.max(0, result.reset - Date.now()),
    };
  } catch (err) {
    // Fail open — Redis call failed (network issue, timeout, etc.).
    console.error("[ratelimit] Redis error, failing open:", err);
    return { allowed: true, resetInMs: 0 };
  }
}
