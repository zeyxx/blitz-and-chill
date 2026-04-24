import { describe, it, expect } from "vitest";
import {
  canonicalize,
  buildClaim,
  type MintPermitClaim,
} from "@/lib/mint-permit/canonical-message";
import type { PlayerSignals } from "@blitzchill/shared";

const signals: PlayerSignals = {
  avgTimeMsPerMove: 5000,
  timeVarianceMs: 1200,
  aggressionScore: 0.25,
  resignRate: 0.1,
  avgGameLength: 42,
  openingSpeedRatio: 0.8,
  gamesAnalyzed: 7,
};

describe("canonical-message", () => {
  it("canonicalize produces stable, key-sorted JSON regardless of input key order", () => {
    const a = canonicalize({ b: 1, a: 2, nested: { y: 1, x: 2 } });
    const b = canonicalize({ nested: { x: 2, y: 1 }, a: 2, b: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"a":2,"b":1,"nested":{"x":2,"y":1}}');
  });

  it("buildClaim returns a MintPermitClaim with required fields", () => {
    const claim = buildClaim({
      wallet: "11111111111111111111111111111111",
      nonce: "abc",
      exp: 1_000,
      signals,
    });
    expect(claim.purpose).toBe("blitzchill-mint-permit");
    expect(claim.wallet).toBe("11111111111111111111111111111111");
    expect(claim.nonce).toBe("abc");
    expect(claim.exp).toBe(1_000);
    expect(claim.signals).toEqual(signals);
  });

  it("canonicalize(buildClaim(...)) is deterministic across calls", () => {
    const args = { wallet: "W", nonce: "N", exp: 42, signals };
    const c1: MintPermitClaim = buildClaim(args);
    const c2: MintPermitClaim = buildClaim(args);
    expect(canonicalize(c1)).toBe(canonicalize(c2));
  });
});
