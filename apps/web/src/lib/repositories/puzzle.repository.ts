import { prisma } from "@blitzchill/db";
import { calculateGlicko2 } from "@blitzchill/shared";

const DEFAULT_RATING = 1500;
const DEFAULT_RD = 350;
const DEFAULT_VOLATILITY = 0.06;

/** Deterministic daily puzzle index from date string "YYYY-MM-DD". */
function dailyIndex(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export async function findDailyPuzzle(dateStr: string) {
  const count = await prisma.puzzle.count({ where: { popularity: { gt: 0 } } });
  if (count === 0) return null;
  const skip = dailyIndex(dateStr) % count;
  const puzzles = await prisma.puzzle.findMany({
    where: { popularity: { gt: 0 } },
    orderBy: { id: "asc" },
    skip,
    take: 1,
    select: { id: true, fen: true, moves: true, rating: true, themes: true, gameUrl: true },
  });
  return puzzles[0] ?? null;
}

export async function findTrainingPuzzles(opts: {
  theme?: string;
  targetRating?: number;
  limit: number;
}) {
  const { theme, targetRating, limit } = opts;
  const where: Record<string, unknown> = {};
  if (theme) where.themes = { contains: theme };
  if (targetRating) {
    where.rating = { gte: targetRating - 200, lte: targetRating + 200 };
  }

  const count = await prisma.puzzle.count({ where });
  if (count === 0) return [];

  const skip = count > limit ? Math.floor(Math.random() * (count - limit)) : 0;
  return prisma.puzzle.findMany({
    where,
    skip,
    take: limit,
    select: { id: true, fen: true, moves: true, rating: true, themes: true },
  });
}

export async function getUserPuzzleRating(userId: string) {
  return prisma.puzzleRating.findUnique({ where: { userId } });
}

export async function recordPuzzleAttempt(opts: {
  userId: string;
  puzzleId: string;
  success: boolean;
  timeMs: number;
  puzzleRating: number;
  puzzleRd: number;
}) {
  const { userId, puzzleId, success, timeMs, puzzleRating, puzzleRd } = opts;

  const existing = await prisma.puzzleRating.findUnique({ where: { userId } });
  const player = {
    rating: existing?.rating ?? DEFAULT_RATING,
    rd: existing?.rd ?? DEFAULT_RD,
    volatility: existing?.volatility ?? DEFAULT_VOLATILITY,
  };

  const updated = calculateGlicko2(player, [
    { opponentRating: puzzleRating, opponentRd: puzzleRd, score: success ? 1.0 : 0.0 },
  ]);

  const now = new Date();
  const lastSolved = existing?.lastSolvedAt;
  const hoursSinceLast = lastSolved
    ? (now.getTime() - lastSolved.getTime()) / 3_600_000
    : Infinity;

  const streakBroken = hoursSinceLast > 48;
  const currentStreak = success
    ? (streakBroken ? 1 : (existing?.currentStreak ?? 0) + 1)
    : (existing?.currentStreak ?? 0);
  const bestStreak = Math.max(existing?.bestStreak ?? 0, currentStreak);

  const [puzzleRatingRow] = await prisma.$transaction([
    prisma.puzzleRating.upsert({
      where: { userId },
      create: {
        userId,
        rating: updated.rating,
        rd: updated.rd,
        volatility: updated.volatility,
        puzzlesSolved: success ? 1 : 0,
        puzzlesFailed: success ? 0 : 1,
        currentStreak,
        bestStreak,
        lastSolvedAt: success ? now : null,
      },
      update: {
        rating: updated.rating,
        rd: updated.rd,
        volatility: updated.volatility,
        puzzlesSolved: { increment: success ? 1 : 0 },
        puzzlesFailed: { increment: success ? 0 : 1 },
        currentStreak,
        bestStreak,
        lastSolvedAt: success ? now : undefined,
      },
    }),
    prisma.puzzleAttempt.create({
      data: { userId, puzzleId, success, timeMs },
    }),
  ]);

  return {
    newRating: Math.round(updated.rating),
    ratingChange: Math.round(updated.rating - player.rating),
    rd: Math.round(updated.rd),
    currentStreak: puzzleRatingRow.currentStreak,
  };
}
