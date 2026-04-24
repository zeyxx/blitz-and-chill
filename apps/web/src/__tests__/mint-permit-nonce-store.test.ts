import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { createNonceStore } from "@/lib/mint-permit/nonce-store";

describe("nonce-store", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("issue() returns a UUID-shaped string and an absolute exp", () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce, exp } = store.issue();
    expect(nonce).toMatch(/^[0-9a-f-]{36}$/);
    expect(exp).toBe(Date.now() + 5 * 60_000);
  });

  it("consume() returns true for an unused, unexpired nonce", () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce } = store.issue();
    expect(store.consume(nonce)).toBe(true);
  });

  it("consume() returns false on second use (single-use)", () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce } = store.issue();
    expect(store.consume(nonce)).toBe(true);
    expect(store.consume(nonce)).toBe(false);
  });

  it("consume() returns false for an unknown nonce", () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    expect(store.consume("not-a-real-nonce")).toBe(false);
  });

  it("consume() returns false after the TTL has passed", () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 1024 });
    const { nonce } = store.issue();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    expect(store.consume(nonce)).toBe(false);
  });

  it("evicts oldest entry when capacity is exceeded", () => {
    const store = createNonceStore({ ttlMs: 5 * 60_000, capacity: 2 });
    const { nonce: a } = store.issue();
    const { nonce: b } = store.issue();
    const { nonce: c } = store.issue();
    expect(store.consume(a)).toBe(false); // evicted
    expect(store.consume(b)).toBe(true);
    expect(store.consume(c)).toBe(true);
  });
});
