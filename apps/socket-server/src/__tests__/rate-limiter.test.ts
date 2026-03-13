import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { RateLimiter } from "../middleware/rate-limiter.js";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
  });

  it("allows events within the limit", () => {
    // game:move allows 5 per 1000ms
    for (let i = 0; i < 5; i++) {
      expect(limiter.check("socket-1", "game:move")).toBe(true);
    }
  });

  it("blocks events exceeding the limit", () => {
    for (let i = 0; i < 5; i++) {
      limiter.check("socket-1", "game:move");
    }
    expect(limiter.check("socket-1", "game:move")).toBe(false);
  });

  it("isolates rate limits per socket", () => {
    for (let i = 0; i < 5; i++) {
      limiter.check("socket-1", "game:move");
    }
    // socket-1 is blocked
    expect(limiter.check("socket-1", "game:move")).toBe(false);
    // socket-2 is unaffected
    expect(limiter.check("socket-2", "game:move")).toBe(true);
  });

  it("isolates rate limits per event type", () => {
    for (let i = 0; i < 5; i++) {
      limiter.check("socket-1", "game:move");
    }
    // game:move blocked, but game:create still allowed
    expect(limiter.check("socket-1", "game:move")).toBe(false);
    expect(limiter.check("socket-1", "game:create")).toBe(true);
  });

  it("applies default limit for unknown events", () => {
    // Default: 30 per 10s
    for (let i = 0; i < 30; i++) {
      expect(limiter.check("socket-1", "unknown:event")).toBe(true);
    }
    expect(limiter.check("socket-1", "unknown:event")).toBe(false);
  });

  it("cleans up on removeSocket", () => {
    for (let i = 0; i < 5; i++) {
      limiter.check("socket-1", "game:move");
    }
    expect(limiter.check("socket-1", "game:move")).toBe(false);

    limiter.removeSocket("socket-1");
    // After removal, socket can send again
    expect(limiter.check("socket-1", "game:move")).toBe(true);
  });

  it("cleans up on destroy", () => {
    for (let i = 0; i < 5; i++) {
      limiter.check("socket-1", "game:move");
    }
    limiter.destroy();
    expect(limiter.check("socket-1", "game:move")).toBe(true);
  });

  it("enforces game:create limit (2 per 10s)", () => {
    expect(limiter.check("socket-1", "game:create")).toBe(true);
    expect(limiter.check("socket-1", "game:create")).toBe(true);
    expect(limiter.check("socket-1", "game:create")).toBe(false);
  });

  it("enforces game:draw:offer limit (2 per 10s)", () => {
    expect(limiter.check("socket-1", "game:draw:offer")).toBe(true);
    expect(limiter.check("socket-1", "game:draw:offer")).toBe(true);
    expect(limiter.check("socket-1", "game:draw:offer")).toBe(false);
  });

  // =========================================================================
  // Boundary and window behavior
  // =========================================================================
  describe("boundary and window behavior", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("allows events again after windowMs expires (game:move — 1000ms)", () => {
      // game:move: max 5 per 1000ms
      for (let i = 0; i < 5; i++) {
        expect(limiter.check("socket-1", "game:move")).toBe(true);
      }
      expect(limiter.check("socket-1", "game:move")).toBe(false);

      // Advance time past the window
      vi.advanceTimersByTime(1001);

      // Should be allowed again
      expect(limiter.check("socket-1", "game:move")).toBe(true);
    });

    it("allows events again after windowMs expires (game:create — 10000ms)", () => {
      // game:create: max 2 per 10000ms
      expect(limiter.check("socket-1", "game:create")).toBe(true);
      expect(limiter.check("socket-1", "game:create")).toBe(true);
      expect(limiter.check("socket-1", "game:create")).toBe(false);

      // Advance time past the window
      vi.advanceTimersByTime(10001);

      // Should be allowed again
      expect(limiter.check("socket-1", "game:create")).toBe(true);
    });

    it("still blocks if window has not fully expired", () => {
      for (let i = 0; i < 5; i++) {
        limiter.check("socket-1", "game:move");
      }
      expect(limiter.check("socket-1", "game:move")).toBe(false);

      // Advance time, but not past the window
      vi.advanceTimersByTime(500);

      expect(limiter.check("socket-1", "game:move")).toBe(false);
    });

    it("prunes old timestamps on check() call", () => {
      // Fill up the bucket
      for (let i = 0; i < 5; i++) {
        limiter.check("socket-1", "game:move");
      }
      expect(limiter.check("socket-1", "game:move")).toBe(false);

      // Advance time past window so old timestamps become stale
      vi.advanceTimersByTime(1001);

      // The next check() should prune old entries and allow new ones
      expect(limiter.check("socket-1", "game:move")).toBe(true);

      // We should be able to fill up the bucket again with 4 more (5 total)
      for (let i = 0; i < 4; i++) {
        expect(limiter.check("socket-1", "game:move")).toBe(true);
      }
      // Now it should be blocked again
      expect(limiter.check("socket-1", "game:move")).toBe(false);
    });

    it("sliding window: partial expiry frees up slots", () => {
      // Send 3 events at t=0
      for (let i = 0; i < 3; i++) {
        limiter.check("socket-1", "game:move");
      }

      // Advance 600ms and send 2 more (total 5, at limit)
      vi.advanceTimersByTime(600);
      expect(limiter.check("socket-1", "game:move")).toBe(true);
      expect(limiter.check("socket-1", "game:move")).toBe(true);
      expect(limiter.check("socket-1", "game:move")).toBe(false);

      // Advance 401ms more (total 1001ms from first 3 events — they expire)
      vi.advanceTimersByTime(401);

      // The 3 events from t=0 are now expired, freeing 3 slots
      expect(limiter.check("socket-1", "game:move")).toBe(true);
    });
  });

  // =========================================================================
  // All event limits
  // =========================================================================
  describe("all event limits", () => {
    it("enforces game:join limit (5 per 5s)", () => {
      for (let i = 0; i < 5; i++) {
        expect(limiter.check("socket-1", "game:join")).toBe(true);
      }
      expect(limiter.check("socket-1", "game:join")).toBe(false);
    });

    it("enforces game:resign limit (2 per 5s)", () => {
      expect(limiter.check("socket-1", "game:resign")).toBe(true);
      expect(limiter.check("socket-1", "game:resign")).toBe(true);
      expect(limiter.check("socket-1", "game:resign")).toBe(false);
    });

    it("enforces game:draw:accept limit (2 per 5s)", () => {
      expect(limiter.check("socket-1", "game:draw:accept")).toBe(true);
      expect(limiter.check("socket-1", "game:draw:accept")).toBe(true);
      expect(limiter.check("socket-1", "game:draw:accept")).toBe(false);
    });

    it("enforces game:draw:decline limit (2 per 5s)", () => {
      expect(limiter.check("socket-1", "game:draw:decline")).toBe(true);
      expect(limiter.check("socket-1", "game:draw:decline")).toBe(true);
      expect(limiter.check("socket-1", "game:draw:decline")).toBe(false);
    });
  });
});
