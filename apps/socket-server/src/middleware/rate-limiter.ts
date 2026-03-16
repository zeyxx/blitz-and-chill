/**
 * In-memory per-socket rate limiter for Socket.IO events.
 * Tracks event timestamps per socket and rejects bursts that exceed limits.
 */

interface RateLimitRule {
  /** Max number of events allowed in the window */
  max: number;
  /** Time window in milliseconds */
  windowMs: number;
}

/** Default rules per event type. */
const EVENT_LIMITS: Record<string, RateLimitRule> = {
  "game:move": { max: 5, windowMs: 1_000 },
  "game:create": { max: 2, windowMs: 10_000 },
  "game:join": { max: 5, windowMs: 5_000 },
  "game:draw:offer": { max: 2, windowMs: 10_000 },
  "game:draw:accept": { max: 2, windowMs: 5_000 },
  "game:draw:decline": { max: 2, windowMs: 5_000 },
  "game:resign": { max: 2, windowMs: 5_000 },
  "matchmaking:join": { max: 2, windowMs: 10_000 },
  "matchmaking:leave": { max: 3, windowMs: 5_000 },
  "game:chat:send": { max: 3, windowMs: 2_000 },
};

/** Fallback for unlisted events. */
const DEFAULT_LIMIT: RateLimitRule = { max: 30, windowMs: 10_000 };

export class RateLimiter {
  /** socketId -> eventName -> timestamps[] */
  private buckets = new Map<string, Map<string, number[]>>();

  /**
   * Check if an event from a socket should be allowed.
   * Returns true if allowed, false if rate-limited.
   */
  check(socketId: string, event: string): boolean {
    const rule = EVENT_LIMITS[event] ?? DEFAULT_LIMIT;
    const now = Date.now();
    const cutoff = now - rule.windowMs;

    let socketBuckets = this.buckets.get(socketId);
    if (!socketBuckets) {
      socketBuckets = new Map();
      this.buckets.set(socketId, socketBuckets);
    }

    let timestamps = socketBuckets.get(event);
    if (!timestamps) {
      timestamps = [];
      socketBuckets.set(event, timestamps);
    }

    // Prune old entries
    const pruned = timestamps.filter((t) => t > cutoff);
    socketBuckets.set(event, pruned);

    if (pruned.length >= rule.max) {
      return false;
    }

    pruned.push(now);
    return true;
  }

  /** Remove all tracking for a socket (on disconnect). */
  removeSocket(socketId: string): void {
    this.buckets.delete(socketId);
  }

  /** Clear all tracking. */
  destroy(): void {
    this.buckets.clear();
  }
}
