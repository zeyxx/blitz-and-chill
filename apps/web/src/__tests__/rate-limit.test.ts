import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { checkRateLimit } from "../lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit(`ip-under-${Date.now()}`, { max: 5, windowMs: 1000 }).limited).toBe(false);
    }
  });

  it("blocks requests over the limit", () => {
    const ip = "ip-over-limit";
    for (let i = 0; i < 3; i++) {
      checkRateLimit(ip, { max: 3, windowMs: 10_000 });
    }
    const result = checkRateLimit(ip, { max: 3, windowMs: 10_000 });
    expect(result.limited).toBe(true);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it("resets after window expires", () => {
    const ip = "ip-reset";
    for (let i = 0; i < 3; i++) {
      checkRateLimit(ip, { max: 3, windowMs: 5_000 });
    }
    expect(checkRateLimit(ip, { max: 3, windowMs: 5_000 }).limited).toBe(true);

    // Advance past the window
    vi.advanceTimersByTime(5_000);

    expect(checkRateLimit(ip, { max: 3, windowMs: 5_000 }).limited).toBe(false);
  });

  it("tracks different IPs independently", () => {
    for (let i = 0; i < 3; i++) {
      checkRateLimit("ip-a", { max: 3, windowMs: 10_000 });
    }
    expect(checkRateLimit("ip-a", { max: 3, windowMs: 10_000 }).limited).toBe(true);
    expect(checkRateLimit("ip-b", { max: 3, windowMs: 10_000 }).limited).toBe(false);
  });
});
