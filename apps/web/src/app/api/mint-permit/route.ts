import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { createHmac } from "node:crypto";

export const runtime = "nodejs";

import { getClientIp } from "@/lib/request-ip";
import { getNonceStore } from "@/lib/mint-permit/nonce-store";
import { verifyWalletSignature } from "@/lib/mint-permit/signature-verifier";
import { checkWalletRateLimit } from "@/lib/mint-permit/wallet-rate-limiter";
import { gateClassify } from "@/lib/mint-permit/classifier-gate";
import { signPermit } from "@/lib/mint-permit/permit-signer";
import { getArweaveUploader } from "@/lib/mint-permit/arweave-uploader";
import { buildMetadata } from "@/lib/mint-permit/metadata";
import { prisma } from "@blitzchill/db";
import type { MintPermitClaim } from "@/lib/mint-permit/canonical-message";
import type { PlayerSignals } from "@blitzchill/shared";

// HMAC-SHA256 with server-side pepper — raw SHA256 of IPv4 is brute-forceable
// (4B possibilities, rainbow tables exist). Pepper makes inversion infeasible
// without the key. Pepper is required in production; dev falls back to a fixed
// placeholder that makes the hash useless for tracking but keeps the schema intact.
const IP_PEPPER = process.env.IP_HASH_PEPPER;
if (!IP_PEPPER && process.env.NODE_ENV === "production") {
  throw new Error("IP_HASH_PEPPER env var required in production");
}

function hashIp(ip: string): string {
  return createHmac("sha256", IP_PEPPER ?? "dev-placeholder")
    .update(ip)
    .digest("hex");
}

const MAX_CLAIM_TTL_MS = 10 * 60_000;

function isPlayerSignals(v: unknown): v is PlayerSignals {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return (
    Number.isFinite(s.avgTimeMsPerMove) &&
    Number.isFinite(s.timeVarianceMs) &&
    Number.isFinite(s.aggressionScore) &&
    Number.isFinite(s.resignRate) &&
    Number.isFinite(s.avgGameLength) &&
    Number.isFinite(s.openingSpeedRatio) &&
    Number.isFinite(s.gamesAnalyzed)
  );
}

function isMintPermitClaim(v: unknown): v is MintPermitClaim {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  return (
    c.purpose === "blitzchill-mint-permit" &&
    typeof c.wallet === "string" &&
    typeof c.nonce === "string" &&
    Number.isFinite(c.exp) &&
    isPlayerSignals(c.signals)
  );
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = await checkRateLimit(ip);
  if (ipLimit.limited) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter ?? 60) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = body as { claim?: unknown; signatureBase58?: unknown };
  if (!isMintPermitClaim(parsed.claim) || typeof parsed.signatureBase58 !== "string") {
    return NextResponse.json({ error: "Malformed body" }, { status: 400 });
  }

  const claim = parsed.claim;
  const signatureBase58 = parsed.signatureBase58;

  if (Date.now() > claim.exp) {
    return NextResponse.json({ error: "Claim expired" }, { status: 400 });
  }

  if (claim.exp - Date.now() > MAX_CLAIM_TTL_MS) {
    return NextResponse.json({ error: "Claim expiration too far in future" }, { status: 400 });
  }

  if (!(await getNonceStore().consume(claim.nonce))) {
    return NextResponse.json({ error: "Invalid or expired nonce" }, { status: 400 });
  }

  if (!verifyWalletSignature({ claim, signatureBase58 })) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const walletLimit = await checkWalletRateLimit(claim.wallet);
  if (walletLimit.limited) {
    return NextResponse.json(
      { error: "Wallet rate-limited (1 permit per hour)" },
      { status: 429, headers: { "Retry-After": String(walletLimit.retryAfter ?? 3600) } }
    );
  }

  const gate = gateClassify(claim.signals);
  if (!gate.ok) {
    // Fire-and-forget: log rejected attempt as labeled training data (K15 glaive).
    prisma.mintPermitRejection.create({
      data: { reason: gate.reason, signals: { ...claim.signals }, ipHash: hashIp(ip) },
    }).catch((err: unknown) => {
      console.error("[mint-permit] rejection log failed:", err);
    });
    return NextResponse.json({ error: gate.reason }, { status: 422 });
  }

  const baseUrl = process.env.PUBLIC_BASE_URL ?? new URL(request.url).origin;
  let uri: string;
  try {
    const metadata = buildMetadata({
      wallet: claim.wallet,
      personality: gate.result,
      imageUrl: `${baseUrl}/api/og/personality/archetype/${gate.result.archetype.id}`,
    });
    uri = await getArweaveUploader().uploadJson(metadata);
  } catch (err) {
    console.error("[mint-permit] Arweave upload failed:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 502 });
  }

  const signed = signPermit({
    wallet: claim.wallet,
    personality: gate.result,
    uri,
    issuedAt: Date.now(),
  });

  return NextResponse.json({
    permit: signed.permit,
    signatureBase58: signed.signatureBase58,
    uri,
  });
}
