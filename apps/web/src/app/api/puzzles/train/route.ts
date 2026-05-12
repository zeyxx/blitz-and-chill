import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { requireAuth } from "@/lib/auth-guard";
import { findTrainingPuzzles, getUserPuzzleRating } from "@/lib/repositories/puzzle.repository";

const MAX_LIMIT = 20;

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  const { searchParams } = request.nextUrl;
  const theme = searchParams.get("theme") ?? undefined;
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "10", 10), MAX_LIMIT);

  let targetRating: number | undefined;
  const userId = await requireAuth();
  if (userId) {
    const pr = await getUserPuzzleRating(userId);
    targetRating = pr ? Math.round(pr.rating) : 1500;
  }

  try {
    const puzzles = await findTrainingPuzzles({ theme, targetRating, limit });
    return NextResponse.json({ puzzles });
  } catch (error) {
    console.error("[API] GET /api/puzzles/train error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
