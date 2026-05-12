import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { computeStats, computeActivityStreak } from "@/lib/profile-utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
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

    const [rating, stats, puzzleRating, activityStreak] = await Promise.all([
      prisma.rating.findUnique({ where: { userId } }),
      computeStats(userId),
      prisma.puzzleRating.findUnique({ where: { userId } }),
      computeActivityStreak(userId),
    ]);

    return NextResponse.json({
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      },
      rating: rating ? {
        rating: Math.round(rating.rating),
        rd: Math.round(rating.rd),
        gamesPlayed: rating.gamesPlayed,
      } : null,
      stats,
      activityStreak,
      puzzleRating: puzzleRating ? {
        rating: Math.round(puzzleRating.rating),
        rd: Math.round(puzzleRating.rd),
        puzzlesSolved: puzzleRating.puzzlesSolved,
        puzzlesFailed: puzzleRating.puzzlesFailed,
        currentStreak: puzzleRating.currentStreak,
        bestStreak: puzzleRating.bestStreak,
      } : null,
    });
  } catch (error) {
    console.error("[API] GET /api/profile error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
