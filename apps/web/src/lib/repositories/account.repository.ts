import { prisma } from "@blitzchill/db";

/** Returns all data needed for a GDPR data export. */
export async function findAccountExportData(userId: string) {
  const [user, rating, games, puzzleRating, puzzleAttempts] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, image: true, createdAt: true, updatedAt: true, emailVerified: true },
    }),
    prisma.rating.findUnique({ where: { userId } }),
    prisma.game.findMany({
      where: { OR: [{ whiteId: userId }, { blackId: userId }], deletedAt: null },
      orderBy: { createdAt: "desc" },
    }),
    prisma.puzzleRating.findUnique({ where: { userId } }),
    prisma.puzzleAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { puzzleId: true, success: true, timeMs: true, createdAt: true },
    }),
  ]);
  return { user, rating, games, puzzleRating, puzzleAttempts };
}
