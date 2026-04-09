import { prisma } from "@blitzchill/db";

/** Count wins, losses, draws for a user using indexed count queries. */
export async function computeStats(userId: string) {
  const [wins, losses, draws] = await Promise.all([
    prisma.game.count({
      where: {
        OR: [
          { whiteId: userId, result: "1-0" },
          { blackId: userId, result: "0-1" },
        ],
        deletedAt: null,
      },
    }),
    prisma.game.count({
      where: {
        OR: [
          { whiteId: userId, result: "0-1" },
          { blackId: userId, result: "1-0" },
        ],
        deletedAt: null,
      },
    }),
    prisma.game.count({
      where: {
        OR: [{ whiteId: userId }, { blackId: userId }],
        result: "1/2-1/2",
        deletedAt: null,
      },
    }),
  ]);
  return { wins, losses, draws, total: wins + losses + draws };
}
