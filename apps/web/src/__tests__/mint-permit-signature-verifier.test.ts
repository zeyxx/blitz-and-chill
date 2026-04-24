// @vitest-environment node
import { describe, it, expect } from "vitest";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { verifyWalletSignature } from "@/lib/mint-permit/signature-verifier";
import { canonicalize, buildClaim } from "@/lib/mint-permit/canonical-message";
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

function newKeypair() {
  const kp = nacl.sign.keyPair();
  return {
    publicKeyBase58: bs58.encode(kp.publicKey),
    secret: kp.secretKey,
  };
}

describe("verifyWalletSignature", () => {
  it("returns true for a valid signature over the canonical claim", () => {
    const { publicKeyBase58, secret } = newKeypair();
    const claim = buildClaim({ wallet: publicKeyBase58, nonce: "n", exp: 99, signals });
    const messageBytes = new TextEncoder().encode(canonicalize(claim));
    const signatureBase58 = bs58.encode(nacl.sign.detached(messageBytes, secret));
    expect(verifyWalletSignature({ claim, signatureBase58 })).toBe(true);
  });

  it("returns false when the signature is from a different key", () => {
    const a = newKeypair();
    const b = newKeypair();
    const claim = buildClaim({ wallet: a.publicKeyBase58, nonce: "n", exp: 99, signals });
    const messageBytes = new TextEncoder().encode(canonicalize(claim));
    const sigByB = bs58.encode(nacl.sign.detached(messageBytes, b.secret));
    expect(verifyWalletSignature({ claim, signatureBase58: sigByB })).toBe(false);
  });

  it("returns false when the message has been tampered", () => {
    const { publicKeyBase58, secret } = newKeypair();
    const claim = buildClaim({ wallet: publicKeyBase58, nonce: "n", exp: 99, signals });
    const messageBytes = new TextEncoder().encode(canonicalize(claim));
    const sig = bs58.encode(nacl.sign.detached(messageBytes, secret));
    const tampered = { ...claim, nonce: "different" };
    expect(verifyWalletSignature({ claim: tampered, signatureBase58: sig })).toBe(false);
  });

  it("returns false when wallet field is not a valid base58 32-byte key", () => {
    const claim = buildClaim({ wallet: "not-a-real-pubkey", nonce: "n", exp: 99, signals });
    expect(verifyWalletSignature({ claim, signatureBase58: "x" })).toBe(false);
  });
});
