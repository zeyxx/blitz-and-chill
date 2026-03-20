import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const ratings = await prisma.rating.findMany({
      where: { gamesPlayed: { gt: 0 } },
      orderBy: { rating: "desc" },
      take: 100,
      include: {
        user: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    const leaderboard = ratings.map((r: typeof ratings[number], i: number) => ({
      rank: i + 1,
      userId: r.user.id,
      name: r.user.name,
      image: r.user.image,
      rating: Math.round(r.rating),
      gamesPlayed: r.gamesPlayed,
    }));

    return NextResponse.json({ leaderboard });
  } catch (error) {
    console.error("[API] GET /api/leaderboard error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
