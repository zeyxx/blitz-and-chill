import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow() { return {}; }
  },
}));
vi.mock("@upstash/redis", () => ({
  Redis: { fromEnv: () => ({}) },
}));

import {
  checkWalletRateLimit,
  __resetWalletRateLimiterForTests,
} from "@/lib/mint-permit/wallet-rate-limiter";

describe("checkWalletRateLimit (in-memory fallback, 1 per hour)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    __resetWalletRateLimiterForTests();
  });
  afterEach(() => vi.useRealTimers());

  it("first call for a wallet is allowed", async () => {
    const r = await checkWalletRateLimit("walletA");
    expect(r.limited).toBe(false);
  });

  it("second call within the hour is blocked with retryAfter", async () => {
    await checkWalletRateLimit("walletA");
    const r = await checkWalletRateLimit("walletA");
    expect(r.limited).toBe(true);
    expect(r.retryAfter).toBeGreaterThan(0);
    expect(r.retryAfter).toBeLessThanOrEqual(3600);
  });

  it("different wallets are tracked independently", async () => {
    await checkWalletRateLimit("walletA");
    const r = await checkWalletRateLimit("walletB");
    expect(r.limited).toBe(false);
  });

  it("call after the hour is allowed again", async () => {
    await checkWalletRateLimit("walletA");
    vi.advanceTimersByTime(3_600_000 + 1);
    const r = await checkWalletRateLimit("walletA");
    expect(r.limited).toBe(false);
  });
});
