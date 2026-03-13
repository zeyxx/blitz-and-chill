import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, image: true, createdAt: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [rating, allGames] = await Promise.all([
    prisma.rating.findUnique({ where: { userId } }),
    prisma.game.findMany({
      where: {
        OR: [{ whiteId: userId }, { blackId: userId }],
      },
      select: { result: true, whiteId: true },
    }),
  ]);

  let wins = 0, losses = 0, draws = 0;
  for (const g of allGames) {
    const isWhite = g.whiteId === userId;
    if (g.result === "1/2-1/2") draws++;
    else if ((g.result === "1-0" && isWhite) || (g.result === "0-1" && !isWhite)) wins++;
    else losses++;
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      image: user.image,
      createdAt: user.createdAt,
    },
    rating: rating ? {
      rating: Math.round(rating.rating),
      rd: Math.round(rating.rd),
      gamesPlayed: rating.gamesPlayed,
    } : null,
    stats: { wins, losses, draws, total: wins + losses + draws },
  });
}
