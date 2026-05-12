import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

const DAYS = 7;

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function lastNDays(n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    days.push(toDateKey(d));
  }
  return days;
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;
  const since = new Date(Date.now() - DAYS * 86_400_000);

  try {
    const [games, puzzleAttempts] = await Promise.all([
      prisma.game.findMany({
        where: {
          OR: [{ whiteId: userId }, { blackId: userId }],
          deletedAt: null,
          createdAt: { gte: since },
        },
        select: { createdAt: true },
      }),
      prisma.puzzleAttempt.findMany({
        where: { userId, createdAt: { gte: since } },
        select: { createdAt: true, success: true },
      }),
    ]);

    const days = lastNDays(DAYS);

    const activity = days.map((day) => ({
      date: day,
      games: games.filter((g) => toDateKey(g.createdAt) === day).length,
      puzzles: puzzleAttempts.filter((p) => toDateKey(p.createdAt) === day).length,
      puzzlesSolved: puzzleAttempts.filter((p) => toDateKey(p.createdAt) === day && p.success).length,
    }));

    return NextResponse.json({ activity });
  } catch (error) {
    console.error("[API] GET /api/profile/activity error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
