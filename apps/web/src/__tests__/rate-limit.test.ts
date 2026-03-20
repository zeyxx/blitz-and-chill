import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock Upstash modules so the in-memory fallback is used in tests
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow() { return {}; }
  },
}));
vi.mock("@upstash/redis", () => ({
  Redis: { fromEnv: () => ({}) },
}));

// Import after mocks (env vars not set → in-memory fallback)
import { checkRateLimit } from "../lib/rate-limit";

describe("checkRateLimit (in-memory fallback)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", async () => {
    for (let i = 0; i < 5; i++) {
      const result = await checkRateLimit(`ip-under-${i}-${Date.now()}`);
      expect(result.limited).toBe(false);
    }
  });

  it("blocks requests over the limit", async () => {
    const ip = "ip-over-limit";
    for (let i = 0; i < 30; i++) {
      await checkRateLimit(ip);
    }
    const result = await checkRateLimit(ip);
    expect(result.limited).toBe(true);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it("resets after window expires", async () => {
    const ip = "ip-reset";
    for (let i = 0; i < 30; i++) {
      await checkRateLimit(ip);
    }
    expect((await checkRateLimit(ip)).limited).toBe(true);

    // Advance past the 60s window
    vi.advanceTimersByTime(60_000);

    expect((await checkRateLimit(ip)).limited).toBe(false);
  });

  it("tracks different IPs independently", async () => {
    for (let i = 0; i < 30; i++) {
      await checkRateLimit("ip-a");
    }
    expect((await checkRateLimit("ip-a")).limited).toBe(true);
    expect((await checkRateLimit("ip-b")).limited).toBe(false);
  });
});
