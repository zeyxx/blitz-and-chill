import { NextRequest, NextResponse } from "next/server";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { canonicalize } from "@/lib/mint-permit/canonical-message";
import type { MintPermit } from "@/lib/mint-permit/permit-signer";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  if (typeof b.assetAddress !== "string" || typeof b.permitSig !== "string" || typeof b.permit !== "object") {
    return NextResponse.json({ error: "Missing fields: permit, permitSig, assetAddress" }, { status: 400 });
  }

  const permit = b.permit as MintPermit;
  if (!permit.wallet || !permit.archetype?.id || !permit.issuer || !permit.issuedAt) {
    return NextResponse.json({ error: "Invalid permit shape" }, { status: 400 });
  }

  // Verify oracle signature
  try {
    const messageBytes = new TextEncoder().encode(canonicalize(permit));
    const sigBytes = bs58.decode(b.permitSig as string);
    const issuerBytes = bs58.decode(permit.issuer);
    if (!nacl.sign.detached.verify(messageBytes, sigBytes, issuerBytes)) {
      return NextResponse.json({ error: "Invalid permit signature" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });
  }

  try {
    await prisma.personalityCard.upsert({
      where: { assetAddress: b.assetAddress as string },
      create: {
        walletAddress: permit.wallet,
        archetypeId: permit.archetype.id,
        confidence: permit.confidence,
        assetAddress: b.assetAddress as string,
        issuedAt: new Date(permit.issuedAt),
      },
      update: {
        confidence: permit.confidence,
        issuedAt: new Date(permit.issuedAt),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[API] POST /api/tribe/register error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
