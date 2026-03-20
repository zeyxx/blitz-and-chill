import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { computeStats } from "@/lib/profile-utils";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const { userId } = await params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, image: true, createdAt: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const [rating, stats] = await Promise.all([
      prisma.rating.findUnique({ where: { userId } }),
      computeStats(userId),
    ]);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        image: user.image,
        createdAt: user.createdAt,
      },
      rating: rating ? {
        rating: Math.round(rating.rating),
        rd: Math.round(rating.rd),
        gamesPlayed: rating.gamesPlayed,
      } : null,
      stats,
    });
  } catch (error) {
    console.error("[API] GET /api/profile/[userId] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
