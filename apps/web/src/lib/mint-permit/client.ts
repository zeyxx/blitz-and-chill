// Client-side HTTP layer for the mint-permit oracle. Pure functions, no React,
// no wallet adapter coupling — useMintPermit composes this with the Phantom flow.

import type { MintPermit } from "./permit-signer";
import type { MintPermitClaim } from "./canonical-message";

export interface NonceResponse {
  nonce: string;
  exp: number;
}

export interface PermitResponse {
  permit: MintPermit;
  signatureBase58: string;
  uri: string;
}

/**
 * Discriminated error: every kind maps to one specific failure mode the UI
 * needs to render differently. `kind: "server"` is the generic fallback for
 * statuses we did not anticipate.
 */
export type MintPermitClientError =
  | { kind: "rate_limited_ip"; retryAfterSeconds: number }
  | { kind: "rate_limited_wallet"; retryAfterSeconds: number }
  | { kind: "claim_expired" }
  | { kind: "nonce_invalid" }
  | { kind: "signature_invalid" }
  | { kind: "malformed_body" }
  | {
      kind: "gate_failed";
      reason: "insufficient_attested_games" | "no_classification";
    }
  | { kind: "upload_failed" }
  | { kind: "network" }
  | { kind: "server"; status: number };

export class MintPermitError extends Error {
  constructor(public readonly cause: MintPermitClientError) {
    super(cause.kind);
    this.name = "MintPermitError";
  }
}

function parseRetryAfter(headers: Headers, fallbackSeconds: number): number {
  const raw = headers.get("Retry-After");
  if (!raw) return fallbackSeconds;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallbackSeconds;
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function getNonce(): Promise<NonceResponse> {
  let res: Response;
  try {
    res = await fetch("/api/mint-permit/nonce", { method: "GET" });
  } catch {
    throw new MintPermitError({ kind: "network" });
  }

  if (res.status === 429) {
    throw new MintPermitError({
      kind: "rate_limited_ip",
      retryAfterSeconds: parseRetryAfter(res.headers, 60),
    });
  }
  if (!res.ok) {
    throw new MintPermitError({ kind: "server", status: res.status });
  }

  const body = await readJson(res);
  if (typeof body.nonce !== "string" || typeof body.exp !== "number") {
    throw new MintPermitError({ kind: "server", status: res.status });
  }
  return { nonce: body.nonce, exp: body.exp };
}

export async function submitPermit(args: {
  claim: MintPermitClaim;
  signatureBase58: string;
}): Promise<PermitResponse> {
  let res: Response;
  try {
    res = await fetch("/api/mint-permit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(args),
    });
  } catch {
    throw new MintPermitError({ kind: "network" });
  }

  if (res.ok) {
    const body = await readJson(res);
    if (
      typeof body.signatureBase58 === "string" &&
      typeof body.uri === "string" &&
      body.permit &&
      typeof body.permit === "object"
    ) {
      return body as unknown as PermitResponse;
    }
    throw new MintPermitError({ kind: "server", status: res.status });
  }

  const body = await readJson(res);
  const error = typeof body.error === "string" ? body.error : "";

  switch (res.status) {
    case 400:
      if (error === "Claim expired") {
        throw new MintPermitError({ kind: "claim_expired" });
      }
      if (error === "Invalid or expired nonce") {
        throw new MintPermitError({ kind: "nonce_invalid" });
      }
      throw new MintPermitError({ kind: "malformed_body" });
    case 401:
      throw new MintPermitError({ kind: "signature_invalid" });
    case 422: {
      const reason =
        error === "insufficient_attested_games" ||
        error === "no_classification"
          ? error
          : "no_classification";
      throw new MintPermitError({ kind: "gate_failed", reason });
    }
    case 429: {
      const retryAfterSeconds = parseRetryAfter(res.headers, 3600);
      const isWallet = retryAfterSeconds > 60 || error.toLowerCase().includes("wallet");
      throw new MintPermitError({
        kind: isWallet ? "rate_limited_wallet" : "rate_limited_ip",
        retryAfterSeconds,
      });
    }
    case 502:
      throw new MintPermitError({ kind: "upload_failed" });
    default:
      throw new MintPermitError({ kind: "server", status: res.status });
  }
}
