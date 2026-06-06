import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

export const runtime = "nodejs";

const SOLANA_ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = await checkRateLimit(ip);
  if (limit.limited) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter ?? 60) } },
    );
  }

  const wallet = request.nextUrl.searchParams.get("wallet");
  if (!wallet) {
    return NextResponse.json({ error: "wallet parameter required" }, { status: 400 });
  }

  if (!SOLANA_ADDRESS_RE.test(wallet)) {
    return NextResponse.json({ error: "invalid wallet address" }, { status: 400 });
  }

  try {
    const card = await prisma.personalityCard.findFirst({
      where: { walletAddress: wallet },
      orderBy: { issuedAt: "desc" },
      select: {
        archetypeId: true,
        assetAddress: true,
        confidence: true,
        issuedAt: true,
      },
    });

    if (!card) {
      return NextResponse.json({
        verified: false,
        wallet,
        reason: "no indexed personality card",
      });
    }

    return NextResponse.json({
      verified: true,
      wallet,
      archetype: card.archetypeId,
      assetAddress: card.assetAddress,
      confidence: card.confidence,
      issuedAt: card.issuedAt,
    });
  } catch (error) {
    console.error("[API] GET /api/verify error:", error);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}
