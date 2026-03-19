import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  try {
    const { gameId } = await params;

    const game = await prisma.game.findUnique({
      where: { id: gameId },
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
