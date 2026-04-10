import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { GAME_ID_LENGTH, FINISHED_GAME_STATUSES } from "@blitzchill/shared";

const GAME_ID_RE = new RegExp(`^[A-Za-z0-9_-]{${GAME_ID_LENGTH}}$`);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const { gameId } = await params;

    if (!GAME_ID_RE.test(gameId)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const game = await prisma.game.findFirst({
      where: { id: gameId, status: { in: [...FINISHED_GAME_STATUSES] }, deletedAt: null },
      select: {
        id: true,
        result: true,
        endReason: true,
        whiteName: true,
        blackName: true,
        whiteRating: true,
        blackRating: true,
        moves: true,
        timeControl: true,
        createdAt: true,
      },
    });

    if (!game) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(game);
  } catch (error) {
    console.error("[API] GET /api/games/[gameId] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
