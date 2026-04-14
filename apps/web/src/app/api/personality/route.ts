import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { findUserGamesForPersonality } from "@/lib/repositories/game.repository";
import { computeSignals } from "@/lib/chess-personality/signals";
import { classify } from "@/lib/chess-personality/classifier";
import type { GameForPersonality } from "@/lib/chess-personality/signals";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  try {
    const userId = await requireAuth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rows = await findUserGamesForPersonality(userId);

    // Cast Prisma Json to the shape we expect
    const games: GameForPersonality[] = rows.map((g) => ({
      result: g.result,
      endReason: g.endReason,
      whiteId: g.whiteId,
      blackId: g.blackId,
      moves: Array.isArray(g.moves)
        ? (g.moves as { san: string; timeMs?: number }[])
        : null,
    }));

    const signals = computeSignals(games, userId);
    const result = classify(signals);

    if (!result) {
      return NextResponse.json({ error: "Not enough games" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] GET /api/personality error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
