import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { requireAuth } from "@/lib/auth-guard";
import { recordPuzzleAttempt } from "@/lib/repositories/puzzle.repository";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  const userId = await requireAuth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    typeof body !== "object" || body === null ||
    typeof (body as Record<string, unknown>).puzzleId !== "string" ||
    typeof (body as Record<string, unknown>).success !== "boolean" ||
    typeof (body as Record<string, unknown>).timeMs !== "number"
  ) {
    return NextResponse.json({ error: "Invalid body: puzzleId, success, timeMs required" }, { status: 400 });
  }

  const { puzzleId, success, timeMs } = body as { puzzleId: string; success: boolean; timeMs: number };

  const puzzle = await prisma.puzzle.findUnique({
    where: { id: puzzleId },
    select: { rating: true, ratingDeviation: true },
  });
  if (!puzzle) {
    return NextResponse.json({ error: "Puzzle not found" }, { status: 404 });
  }

  try {
    const result = await recordPuzzleAttempt({
      userId,
      puzzleId,
      success,
      timeMs,
      puzzleRating: puzzle.rating,
      puzzleRd: puzzle.ratingDeviation,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] POST /api/puzzles/attempt error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
