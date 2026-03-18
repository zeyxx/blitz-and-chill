import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";

/** Count wins, losses, draws for a user using indexed queries instead of loading all games. */
async function computeStats(userId: string) {
  const [wins, losses, draws] = await Promise.all([
    prisma.game.count({
      where: {
        OR: [
          { whiteId: userId, result: "1-0" },
          { blackId: userId, result: "0-1" },
        ],
      },
    }),
    prisma.game.count({
      where: {
        OR: [
          { whiteId: userId, result: "0-1" },
          { blackId: userId, result: "1-0" },
        ],
      },
    }),
    prisma.game.count({
      where: {
        OR: [{ whiteId: userId }, { blackId: userId }],
        result: "1/2-1/2",
      },
    }),
  ]);
  return { wins, losses, draws, total: wins + losses + draws };
}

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

  const [rating, stats] = await Promise.all([
    prisma.rating.findUnique({ where: { userId } }),
    computeStats(userId),
  ]);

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
    stats,
  });
}
