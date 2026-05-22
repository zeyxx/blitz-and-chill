// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import nacl from "tweetnacl";
import bs58 from "bs58";

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(() => Promise.resolve({ limited: false })),
}));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow() { return {}; }
  },
}));
vi.mock("@upstash/redis", () => ({
  Redis: { fromEnv: () => ({}) },
}));

const uploaderState = vi.hoisted(() => ({ shouldThrow: false }));
vi.mock("@/lib/mint-permit/arweave-uploader", () => {
  return {
    getArweaveUploader: () => ({
      uploadJson: async (payload: unknown) => {
        if (uploaderState.shouldThrow) throw new Error("simulated upload failure");
        const { createHash } = await import("node:crypto");
        const sha = createHash("sha256")
          .update(JSON.stringify(payload))
          .digest("hex")
          .slice(0, 16);
        return `mock://${sha}`;
      },
    }),
    __resetUploaderForTests: () => {
      uploaderState.shouldThrow = false;
    },
    MockArweaveUploader: class {},
  };
});

import { POST } from "@/app/api/mint-permit/route";
import { __resetNonceStoreForTests, getNonceStore } from "@/lib/mint-permit/nonce-store";
import { __resetWalletRateLimiterForTests } from "@/lib/mint-permit/wallet-rate-limiter";
import { __resetSignerForTests } from "@/lib/mint-permit/permit-signer";
import { __resetUploaderForTests } from "@/lib/mint-permit/arweave-uploader";
import { canonicalize, buildClaim } from "@/lib/mint-permit/canonical-message";
import type { PlayerSignals } from "@blitzchill/shared";

function makePost(body: unknown) {
  return new Request("http://localhost:3000/api/mint-permit", {
    method: "POST",
    headers: { "x-forwarded-for": "127.0.0.1", "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as any;
}

const goodSignals: PlayerSignals = {
  avgTimeMsPerMove: 5000,
  timeVarianceMs: 1200,
  aggressionScore: 0.25,
  resignRate: 0.1,
  avgGameLength: 42,
  openingSpeedRatio: 0.8,
  gamesAnalyzed: 7,
};

async function freshSignedClaim(
  signals: PlayerSignals = goodSignals,
  kp: nacl.SignKeyPair = nacl.sign.keyPair(),
  expOverride?: number,
) {
  const wallet = bs58.encode(kp.publicKey);
  const { nonce, exp } = await getNonceStore().issue();
  const claim = buildClaim({ wallet, nonce, exp: expOverride ?? exp, signals });
  const sig = nacl.sign.detached(new TextEncoder().encode(canonicalize(claim)), kp.secretKey);
  return { claim, signatureBase58: bs58.encode(sig), wallet, kp };
}

describe("POST /api/mint-permit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetNonceStoreForTests();
    __resetWalletRateLimiterForTests();
    __resetSignerForTests();
    __resetUploaderForTests();
    delete process.env.BLITZCHILL_PERMIT_SECRET_KEY;
    delete process.env.IRYS_NETWORK;
  });

  it("returns 400 on malformed body", async () => {
    const res = await POST(makePost({ wrong: true }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when nonce is unknown / already consumed", async () => {
    const { claim, signatureBase58 } = await freshSignedClaim();
    const tampered = { ...claim, nonce: "00000000-0000-0000-0000-000000000000" };
    const res = await POST(makePost({ claim: tampered, signatureBase58 }));
    expect(res.status).toBe(400);
  });

  it("returns 401 when wallet signature does not verify", async () => {
    const { claim } = await freshSignedClaim();
    const res = await POST(makePost({ claim, signatureBase58: bs58.encode(new Uint8Array(64)) }));
    expect(res.status).toBe(401);
  });

  it("returns 422 when gameAnalyzed < 5", async () => {
    const signed = await freshSignedClaim({ ...goodSignals, gamesAnalyzed: 3 });
    const res = await POST(makePost({ claim: signed.claim, signatureBase58: signed.signatureBase58 }));
    expect(res.status).toBe(422);
  });

  it("happy path: returns 200 with { permit, signatureBase58, uri }", async () => {
    const signed = await freshSignedClaim();
    const res = await POST(makePost({ claim: signed.claim, signatureBase58: signed.signatureBase58 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.uri).toMatch(/^mock:\/\//);
    expect(body.permit.wallet).toBe(signed.wallet);
    expect(body.permit.archetype.id).toBeTruthy();
    expect(body.signatureBase58).toBeTruthy();
    expect(body.permit.confidence).toBeGreaterThanOrEqual(0.618);
  });

  it("returns 429 on second mint within an hour for same wallet", async () => {
    const first = await freshSignedClaim();
    const r1 = await POST(makePost({ claim: first.claim, signatureBase58: first.signatureBase58 }));
    expect(r1.status).toBe(200);

    const second = await freshSignedClaim(goodSignals, first.kp);
    const r2 = await POST(makePost({ claim: second.claim, signatureBase58: second.signatureBase58 }));
    expect(r2.status).toBe(429);
  });

  it("returns 400 when claim.exp is in the past", async () => {
    const signed = await freshSignedClaim(goodSignals, nacl.sign.keyPair(), Date.now() - 1);
    const res = await POST(makePost({ claim: signed.claim, signatureBase58: signed.signatureBase58 }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Claim expired");
  });

  it("returns 400 when signals contain NaN or Infinity", async () => {
    const badSignals: PlayerSignals = { ...goodSignals, avgTimeMsPerMove: NaN };
    const signed = await freshSignedClaim(badSignals);
    const res = await POST(makePost({ claim: signed.claim, signatureBase58: signed.signatureBase58 }));
    expect(res.status).toBe(400);
  });

  it("returns 502 when Arweave upload throws", async () => {
    uploaderState.shouldThrow = true;
    try {
      const signed = await freshSignedClaim();
      const res = await POST(makePost({ claim: signed.claim, signatureBase58: signed.signatureBase58 }));
      expect(res.status).toBe(502);
    } finally {
      uploaderState.shouldThrow = false;
    }
  });

  it("H-1: returns 400 when claim.exp is more than 10 minutes in the future", async () => {
    const farExpiry = Date.now() + 11 * 60_000;
    const signed = await freshSignedClaim(goodSignals, nacl.sign.keyPair(), farExpiry);
    const res = await POST(makePost({ claim: signed.claim, signatureBase58: signed.signatureBase58 }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Claim expiration too far in future");
  });
});
