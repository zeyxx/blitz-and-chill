/**
 * GET /api/verify?wallet=<solana_address>
 *
 * Proof-of-Humanity verification endpoint.
 * A wallet is verified if it has a PersonalityCard (issued after completing 5+ games).
 *
 * Used by CultScreener / Robinhood SOL raffle integration.
 * Public endpoint, read-only, rate-limited.
 */
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { prisma } from "@blitzchill/db";

import { observe } from "@/lib/cynic";
export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  const wallet = request.nextUrl.searchParams.get("wallet");

  if (!wallet) {
    return NextResponse.json(
      { error: "wallet parameter required" },
      { status: 400 }
    );
  }

  // Basic Solana address validation (32-44 base58 chars)
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) {
    return NextResponse.json(
      { error: "invalid wallet address" },
      { status: 400 }
    );
  }

  try {
    // A PersonalityCard is issued after completing 5+ games — proof of human play
    const card = await prisma.personalityCard.findFirst({
      where: { walletAddress: wallet },
      select: {
        archetypeId: true,
        confidence: true,
        issuedAt: true,
      },
    });

    observe({ tool: "verify_check", target: "external_integration", context: `Check for ${wallet}`, value: { wallet, found: !!card }, tags: ["cultscreener-hit"] });
    if (!card) {
      return NextResponse.json({
        verified: false,
        wallet,
        reason: "no personality card — complete 5+ games to unlock",
      });
    }

    return NextResponse.json({
      verified: true,
      wallet,
      archetype: card.archetypeId,
      confidence: card.confidence,
      issuedAt: card.issuedAt,
    });
  } catch (error) {
    console.error("[API] GET /api/verify error:", error);
    return NextResponse.json(
      { error: "internal server error" },
      { status: 500 }
    );
  }
}
