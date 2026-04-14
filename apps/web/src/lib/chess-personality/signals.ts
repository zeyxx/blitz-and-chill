import type { PlayerSignals } from "@blitzchill/shared";

/** Minimal shape extracted from the Game model for signal computation */
export interface GameForPersonality {
  result: string | null;
  endReason: string | null;
  whiteId: string | null;
  blackId: string | null;
  moves: { san: string; timeMs?: number }[] | null;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Compute PlayerSignals from a set of finished games.
 * Games with no moves are skipped.
 */
export function computeSignals(
  games: GameForPersonality[],
  userId: string
): PlayerSignals {
  const finished = games.filter(
    (g) => g.moves && g.moves.length > 0 && (g.result !== null)
  );

  if (finished.length === 0) {
    return {
      avgTimeMsPerMove: 0,
      timeVarianceMs: 0,
      aggressionScore: 0,
      resignRate: 0,
      avgGameLength: 0,
      openingSpeedRatio: 1,
      gamesAnalyzed: 0,
    };
  }

  let totalTimeMs = 0;
  let totalMoves = 0;
  let totalCaptures = 0;
  let resignCount = 0;
  let totalGameLength = 0;
  const allTimesMs: number[] = [];

  // Opening speed: avg time for first 10 moves
  let openingTimeSum = 0;
  let openingMoveCount = 0;

  for (const game of finished) {
    const moves = game.moves!;
    const isWhite = game.whiteId === userId;

    // Only count moves made by this player (every other move)
    const playerMoves = moves.filter((_, i) => (isWhite ? i % 2 === 0 : i % 2 !== 0));

    for (let i = 0; i < playerMoves.length; i++) {
      const move = playerMoves[i]!;
      const timeMs = move.timeMs ?? 0;

      totalTimeMs += timeMs;
      totalMoves++;
      allTimesMs.push(timeMs);

      if (move.san.includes("x")) totalCaptures++;

      // Opening = first 10 player moves (roughly moves 1-20 of the game)
      if (i < 10) {
        openingTimeSum += timeMs;
        openingMoveCount++;
      }
    }

    totalGameLength += moves.length;

    if (game.endReason === "resign") {
      // Only count if this player was the one who resigned
      const playerWon =
        (isWhite && game.result === "1-0") ||
        (!isWhite && game.result === "0-1");
      if (!playerWon) resignCount++;
    }
  }

  const avgTimeMsPerMove = totalMoves > 0 ? totalTimeMs / totalMoves : 0;
  const timeVarianceMs = stdDev(allTimesMs);
  const aggressionScore = totalMoves > 0 ? totalCaptures / totalMoves : 0;
  const resignRate = finished.length > 0 ? resignCount / finished.length : 0;
  const avgGameLength = finished.length > 0 ? totalGameLength / finished.length : 0;

  const openingAvgMs = openingMoveCount > 0 ? openingTimeSum / openingMoveCount : avgTimeMsPerMove;
  const openingSpeedRatio = avgTimeMsPerMove > 0 ? openingAvgMs / avgTimeMsPerMove : 1;

  return {
    avgTimeMsPerMove,
    timeVarianceMs,
    aggressionScore,
    resignRate,
    avgGameLength,
    openingSpeedRatio,
    gamesAnalyzed: finished.length,
  };
}
