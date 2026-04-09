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

    const [user, rating, games, puzzleRating, puzzleAttempts] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, image: true, createdAt: true, updatedAt: true, emailVerified: true },
      }),
      prisma.rating.findUnique({ where: { userId } }),
      prisma.game.findMany({
        where: { OR: [{ whiteId: userId }, { blackId: userId }], deletedAt: null },
        orderBy: { createdAt: "desc" },
      }),
      prisma.puzzleRating.findUnique({ where: { userId } }),
      prisma.puzzleAttempt.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { puzzleId: true, success: true, timeMs: true, createdAt: true },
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
      puzzleRating: puzzleRating ? {
        rating: Math.round(puzzleRating.rating),
        rd: Math.round(puzzleRating.rd),
        puzzlesSolved: puzzleRating.puzzlesSolved,
        puzzlesFailed: puzzleRating.puzzlesFailed,
        bestStreak: puzzleRating.bestStreak,
      } : null,
      puzzleAttempts,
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
