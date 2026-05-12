import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

const CACHE_TTL = 300; // 5 min

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ archetype: string }> },
) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  const { archetype } = await params;

  try {
    const cards = await prisma.personalityCard.findMany({
      where: { archetypeId: archetype },
      orderBy: { confidence: "desc" },
      take: 50,
      select: {
        walletAddress: true,
        confidence: true,
        assetAddress: true,
        issuedAt: true,
      },
    });

    const total = await prisma.personalityCard.count({ where: { archetypeId: archetype } });

    return NextResponse.json(
      { archetype, members: cards, total },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${CACHE_TTL}, stale-while-revalidate=60`,
        },
      },
    );
  } catch (error) {
    console.error("[API] GET /api/tribe/[archetype] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
