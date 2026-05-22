// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import nacl from "tweetnacl";
import bs58 from "bs58";
import {
  signPermit,
  getBackendPublicKeyBase58,
  __resetSignerForTests,
} from "@/lib/mint-permit/permit-signer";
import { canonicalize } from "@/lib/mint-permit/canonical-message";
import type { PlayerSignals, PersonalityResult } from "@blitzchill/shared";

const signals: PlayerSignals = {
  avgTimeMsPerMove: 5000,
  timeVarianceMs: 1200,
  aggressionScore: 0.25,
  resignRate: 0.1,
  avgGameLength: 42,
  openingSpeedRatio: 0.8,
  gamesAnalyzed: 7,
};

const personality: PersonalityResult = {
  archetype: { id: "intuitif", name: "L'Intuitif", tagline: "Plays on instinct" },
  signals,
  stats: [
    { label: "Temps moyen par coup", value: "5s" },
    { label: "Coups de capture", value: "25%" },
    { label: "Durée moyenne d'une partie", value: "42 coups" },
  ],
  confidence: 0.7,
};

describe("permit-signer", () => {
  beforeEach(() => {
    __resetSignerForTests();
    delete process.env.BLITZCHILL_PERMIT_SECRET_KEY;
  });

  it("signPermit returns a base58 64-byte signature over canonicalized permit", () => {
    const signed = signPermit({
      wallet: "11111111111111111111111111111111",
      personality,
      uri: "ar://abc",
      issuedAt: 1000,
    });
    const sigBytes = bs58.decode(signed.signatureBase58);
    expect(sigBytes.length).toBe(64);
    expect(signed.permit.wallet).toBe("11111111111111111111111111111111");
    expect(signed.permit.uri).toBe("ar://abc");
  });

  it("signature verifies against the backend public key", () => {
    const signed = signPermit({
      wallet: "11111111111111111111111111111111",
      personality,
      uri: "ar://abc",
      issuedAt: 1000,
    });
    const pubKey = bs58.decode(getBackendPublicKeyBase58());
    const messageBytes = new TextEncoder().encode(canonicalize(signed.permit));
    expect(
      nacl.sign.detached.verify(messageBytes, bs58.decode(signed.signatureBase58), pubKey)
    ).toBe(true);
  });

  it("loads the keypair from BLITZCHILL_PERMIT_SECRET_KEY when set", () => {
    const kp = nacl.sign.keyPair();
    process.env.BLITZCHILL_PERMIT_SECRET_KEY = bs58.encode(kp.secretKey);
    __resetSignerForTests();
    expect(getBackendPublicKeyBase58()).toBe(bs58.encode(kp.publicKey));
  });

  it("H-5: throws on load if BLITZCHILL_PERMIT_SECRET_KEY missing in production", () => {
    const originalEnv = process.env.NODE_ENV;
    try {
      (process.env as any).NODE_ENV = "production";
      __resetSignerForTests();
      expect(() => getBackendPublicKeyBase58()).toThrow(
        "BLITZCHILL_PERMIT_SECRET_KEY required in production"
      );
    } finally {
      (process.env as any).NODE_ENV = originalEnv;
    }
  });
});
