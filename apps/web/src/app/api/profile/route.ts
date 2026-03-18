import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";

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

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const [rating, stats] = await Promise.all([
    prisma.rating.findUnique({ where: { userId } }),
    computeStats(userId),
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
  });
}
