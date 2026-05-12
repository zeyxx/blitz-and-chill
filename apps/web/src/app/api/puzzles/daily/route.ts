import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { findDailyPuzzle } from "@/lib/repositories/puzzle.repository";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  const dateStr = new Date().toISOString().slice(0, 10);
  try {
    const puzzle = await findDailyPuzzle(dateStr);
    if (!puzzle) {
      return NextResponse.json({ error: "No puzzles available" }, { status: 503 });
    }
    return NextResponse.json({ puzzle, date: dateStr });
  } catch (error) {
    console.error("[API] GET /api/puzzles/daily error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
