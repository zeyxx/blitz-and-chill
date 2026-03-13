import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [rating, stats] = await Promise.all([
    prisma.rating.findUnique({ where: { userId: session.user.id } }),
    prisma.game.groupBy({
      by: ["result"],
      where: {
        OR: [
          { whiteId: session.user.id },
          { blackId: session.user.id },
        ],
      },
      _count: true,
    }),
  ]);

  // Compute W/L/D from the user's perspective
  const allGames = await prisma.game.findMany({
    where: {
      OR: [
        { whiteId: session.user.id },
        { blackId: session.user.id },
      ],
    },
    select: { result: true, whiteId: true },
  });

  let wins = 0, losses = 0, draws = 0;
  for (const g of allGames) {
    const isWhite = g.whiteId === session.user.id;
    if (g.result === "1/2-1/2") draws++;
    else if ((g.result === "1-0" && isWhite) || (g.result === "0-1" && !isWhite)) wins++;
    else losses++;
  }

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
    stats: { wins, losses, draws, total: wins + losses + draws },
  });
}
