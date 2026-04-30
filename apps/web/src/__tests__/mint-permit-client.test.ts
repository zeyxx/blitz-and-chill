// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getNonce,
  submitPermit,
  MintPermitError,
} from "@/lib/mint-permit/client";
import { buildClaim } from "@/lib/mint-permit/canonical-message";
import type { PlayerSignals } from "@blitzchill/shared";

const goodSignals: PlayerSignals = {
  avgTimeMsPerMove: 5000,
  timeVarianceMs: 1200,
  aggressionScore: 0.25,
  resignRate: 0.1,
  avgGameLength: 42,
  openingSpeedRatio: 0.8,
  gamesAnalyzed: 7,
};

function mockJsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function buildClaimForTests() {
  return buildClaim({
    wallet: "WaLLEtAddRESS",
    nonce: "00000000-0000-0000-0000-000000000001",
    exp: Date.now() + 30_000,
    signals: goodSignals,
  });
}

describe("mint-permit client.getNonce", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns {nonce, exp} on 200", async () => {
    const exp = Date.now() + 30_000;
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(200, { nonce: "abc", exp }),
    );
    const out = await getNonce();
    expect(out).toEqual({ nonce: "abc", exp });
  });

  it("throws rate_limited_ip with parsed Retry-After on 429", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(429, { error: "Too many requests" }, { "Retry-After": "12" }),
    );
    await expect(getNonce()).rejects.toMatchObject({
      cause: { kind: "rate_limited_ip", retryAfterSeconds: 12 },
    });
  });

  it("throws network on fetch rejection", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    await expect(getNonce()).rejects.toMatchObject({
      cause: { kind: "network" },
    });
  });

  it("throws server when body shape is wrong", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(200, { not: "valid" }),
    );
    await expect(getNonce()).rejects.toMatchObject({
      cause: { kind: "server" },
    });
  });
});

describe("mint-permit client.submitPermit", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const baseArgs = () => ({ claim: buildClaimForTests(), signatureBase58: "sig" });

  it("returns response on 200", async () => {
    const permitBody = {
      permit: {
        wallet: "W",
        archetype: { id: "x", name: "X", tagline: "..." },
        confidence: 0.8,
        uri: "mock://abc",
        issuedAt: 0,
        issuer: "ISSUER",
      },
      signatureBase58: "PERMIT_SIG",
      uri: "mock://abc",
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(mockJsonResponse(200, permitBody));
    const out = await submitPermit(baseArgs());
    expect(out.uri).toBe("mock://abc");
    expect(out.permit.wallet).toBe("W");
  });

  it("maps 400 'Claim expired' to claim_expired", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(400, { error: "Claim expired" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "claim_expired" },
    });
  });

  it("maps 400 'Invalid or expired nonce' to nonce_invalid", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(400, { error: "Invalid or expired nonce" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "nonce_invalid" },
    });
  });

  it("maps any other 400 to malformed_body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(400, { error: "Malformed body" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "malformed_body" },
    });
  });

  it("maps 401 to signature_invalid", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(401, { error: "Invalid signature" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "signature_invalid" },
    });
  });

  it("maps 422 insufficient_attested_games to gate_failed", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(422, { error: "insufficient_attested_games" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "gate_failed", reason: "insufficient_attested_games" },
    });
  });

  it("maps 422 no_classification to gate_failed", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(422, { error: "no_classification" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "gate_failed", reason: "no_classification" },
    });
  });

  it("maps 429 with large Retry-After to rate_limited_wallet", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(
        429,
        { error: "Wallet rate-limited (1 permit per hour)" },
        { "Retry-After": "3600" },
      ),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "rate_limited_wallet", retryAfterSeconds: 3600 },
    });
  });

  it("maps 429 with short Retry-After to rate_limited_ip", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(429, { error: "Too many requests" }, { "Retry-After": "30" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "rate_limited_ip", retryAfterSeconds: 30 },
    });
  });

  it("maps 502 to upload_failed", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(502, { error: "Upload failed" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "upload_failed" },
    });
  });

  it("maps unknown status to server", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(503, { error: "service unavailable" }),
    );
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "server", status: 503 },
    });
  });

  it("maps fetch rejection to network", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    await expect(submitPermit(baseArgs())).rejects.toMatchObject({
      cause: { kind: "network" },
    });
  });

  it("MintPermitError is an Error with named kind", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse(401, { error: "x" }),
    );
    try {
      await submitPermit(baseArgs());
      throw new Error("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(MintPermitError);
      expect((err as MintPermitError).cause.kind).toBe("signature_invalid");
    }
  });
});
