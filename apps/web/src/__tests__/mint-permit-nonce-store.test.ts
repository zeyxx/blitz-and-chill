import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { createNonceStore } from "@/lib/mint-permit/nonce-store";
import { __resetRedisForTests } from "@/lib/mint-permit/redis-store";

describe("nonce-store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    __resetRedisForTests();
  });
  afterEach(() => vi.useRealTimers());

  it("issue() returns a UUID-shaped string and an absolute exp", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce, exp } = await store.issue();
    expect(nonce).toMatch(/^[0-9a-f-]{36}$/);
    expect(exp).toBe(Date.now() + 5 * 60_000);
  });

  it("consume() returns true for an unused, unexpired nonce", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce } = await store.issue();
    expect(await store.consume(nonce)).toBe(true);
  });

  it("consume() returns false on second use (single-use)", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce } = await store.issue();
    expect(await store.consume(nonce)).toBe(true);
    expect(await store.consume(nonce)).toBe(false);
  });

  it("consume() returns false for an unknown nonce", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    expect(await store.consume("not-a-real-nonce")).toBe(false);
  });

  it("consume() returns false after the TTL has passed", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce } = await store.issue();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    expect(await store.consume(nonce)).toBe(false);
  });

  it("evicts oldest entry when capacity is exceeded", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 2 });
    const { nonce: a } = await store.issue();
    const { nonce: b } = await store.issue();
    const { nonce: c } = await store.issue();
    expect(await store.consume(a)).toBe(false); // evicted
    expect(await store.consume(b)).toBe(true);
    expect(await store.consume(c)).toBe(true);
  });

  it("H-3: nonces issued from same store instance are individually consumable", async () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 100 });
    const issued = await Promise.all(
      Array.from({ length: 10 }, () => store.issue())
    );
    // consume in reverse order to verify independence
    const consumed = await Promise.all(
      issued.reverse().map(({ nonce }) => store.consume(nonce))
    );
    expect(consumed).toEqual(Array(10).fill(true));
  });
});
