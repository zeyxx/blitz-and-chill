import { prisma } from "@blitzchill/db";

const MS_PER_DAY = 86_400_000;

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function computeBestStreak(sortedDaysDesc: string[]): number {
  if (sortedDaysDesc.length === 0) return 0;
  let best = 1;
  let current = 1;
  for (let i = 1; i < sortedDaysDesc.length; i++) {
    const prev = new Date(sortedDaysDesc[i - 1]!).getTime();
    const curr = new Date(sortedDaysDesc[i]!).getTime();
    if (Math.round((prev - curr) / MS_PER_DAY) === 1) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

/**
 * Streak quotidien indulgent — 48h tolerance.
 * Counts consecutive calendar days with ≥1 game or puzzle attempt.
 * Streak resets only if last activity was > 2 calendar days ago.
 */
export async function computeActivityStreak(userId: string) {
  const [games, puzzles] = await Promise.all([
    prisma.game.findMany({
      where: { OR: [{ whiteId: userId }, { blackId: userId }], deletedAt: null },
      select: { createdAt: true },
    }),
    prisma.puzzleAttempt.findMany({
      where: { userId },
      select: { createdAt: true },
    }),
  ]);

  const allDays = [
    ...games.map((g) => toDateKey(g.createdAt)),
    ...puzzles.map((p) => toDateKey(p.createdAt)),
  ];
  const uniqueDays = [...new Set(allDays)].sort().reverse();

  if (uniqueDays.length === 0) return { currentStreak: 0, bestStreak: 0 };

  const now = Date.now();
  const lastActiveTs = new Date(uniqueDays[0]!).getTime();
  // 48h indulgent: streak survives if last activity was within 2 calendar days
  const daysSinceLast = Math.floor((now - lastActiveTs) / MS_PER_DAY);
  if (daysSinceLast > 2) return { currentStreak: 0, bestStreak: computeBestStreak(uniqueDays) };

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]!).getTime();
    const curr = new Date(uniqueDays[i]!).getTime();
    if (Math.round((prev - curr) / MS_PER_DAY) === 1) streak++;
    else break;
  }

  return { currentStreak: streak, bestStreak: computeBestStreak(uniqueDays) };
}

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
