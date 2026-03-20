/**
 * Rate limiter for API routes.
 *
 * Uses Upstash Redis sliding window when UPSTASH_REDIS_REST_URL is set.
 * Falls back to in-memory limiting for local dev (resets on cold start).
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// --- Upstash limiter (production) ---
let upstashLimiter: Ratelimit | null = null;

if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  upstashLimiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(30, "60 s"),
    prefix: "ratelimit:api",
  });
}

// --- In-memory fallback (dev) ---
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const memStore = new Map<string, RateLimitEntry>();

function checkMemory(ip: string, max: number, windowMs: number): { limited: boolean; retryAfter?: number } {
  const now = Date.now();
  const entry = memStore.get(ip);

  if (!entry || now >= entry.resetAt) {
    memStore.set(ip, { count: 1, resetAt: now + windowMs });
    return { limited: false };
  }

  entry.count++;

  if (entry.count > max) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return { limited: true, retryAfter };
  }

  return { limited: false };
}

/**
 * Check if a request from the given IP should be rate-limited.
 * Returns { limited: false } if allowed, or { limited: true, retryAfter } if blocked.
 */
export async function checkRateLimit(ip: string): Promise<{ limited: boolean; retryAfter?: number }> {
  if (upstashLimiter) {
    const { success, reset } = await upstashLimiter.limit(ip);
    if (!success) {
      const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
      return { limited: true, retryAfter };
    }
    return { limited: false };
  }

  // Fallback: in-memory (dev / missing env vars)
  return checkMemory(ip, 30, 60_000);
}
