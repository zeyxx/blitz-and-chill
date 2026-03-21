import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const [user, rating, games] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, image: true, createdAt: true, updatedAt: true, emailVerified: true },
      }),
      prisma.rating.findUnique({ where: { userId } }),
      prisma.game.findMany({
        where: { OR: [{ whiteId: userId }, { blackId: userId }] },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      user,
      rating: rating ? {
        rating: Math.round(rating.rating),
        rd: Math.round(rating.rd),
        volatility: rating.volatility,
        gamesPlayed: rating.gamesPlayed,
      } : null,
      games: games.map((g: (typeof games)[number]) => ({
        id: g.id,
        result: g.result,
        endReason: g.endReason,
        pgn: g.pgn,
        moves: g.moves,
        timeControl: g.timeControl,
        whiteName: g.whiteName,
        blackName: g.blackName,
        whiteRating: g.whiteRating,
        blackRating: g.blackRating,
        createdAt: g.createdAt,
      })),
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="blitzchill-data-export.json"',
      },
    });
  } catch (error) {
    console.error("[API] GET /api/account/export error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
