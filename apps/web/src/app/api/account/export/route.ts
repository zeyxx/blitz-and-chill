import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { requireAuth } from "@/lib/auth-guard";
import { findAccountExportData } from "@/lib/repositories/account.repository";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const userId = await requireAuth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { user, rating, games, puzzleRating, puzzleAttempts } = await findAccountExportData(userId);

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
