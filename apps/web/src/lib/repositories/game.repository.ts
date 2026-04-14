import { prisma } from "@blitzchill/db";
import { FINISHED_GAME_STATUSES } from "@blitzchill/shared";

const FINISHED_STATUSES = [...FINISHED_GAME_STATUSES];

/** Returns a finished, non-deleted game by ID for public display. */
export async function findPublicGame(gameId: string) {
  return prisma.game.findFirst({
    where: { id: gameId, status: { in: FINISHED_STATUSES }, deletedAt: null },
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
}

/** Returns a page of games for a user. */
export async function findUserGames(userId: string, page: number, pageSize: number) {
  const where = {
    OR: [{ whiteId: userId }, { blackId: userId }],
    deletedAt: null,
  };
  const [games, total] = await Promise.all([
    prisma.game.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        result: true,
        endReason: true,
        whiteName: true,
        blackName: true,
        whiteRating: true,
        blackRating: true,
        whiteId: true,
        blackId: true,
        timeControl: true,
        createdAt: true,
      },
    }),
    prisma.game.count({ where }),
  ]);
  return { games, total };
}

/** Returns the last N games for a user with move data, for Chess Personality computation. */
export async function findUserGamesForPersonality(userId: string, limit = 50) {
  return prisma.game.findMany({
    where: {
      OR: [{ whiteId: userId }, { blackId: userId }],
      status: { in: FINISHED_STATUSES },
      deletedAt: null,
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      result: true,
      endReason: true,
      whiteId: true,
      blackId: true,
      moves: true,
    },
  });
}

/** Returns all games for a user (for data export). */
export async function findUserAllGames(userId: string) {
  return prisma.game.findMany({
    where: { OR: [{ whiteId: userId }, { blackId: userId }], deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}
