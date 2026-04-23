// apps/web/src/lib/chess-personality/client-signals.ts
import type { PlayerSignals } from "@blitzchill/shared";
import type { LocalCompletedGame } from "./local-games/types";

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Client-side equivalent of lib/chess-personality/signals.ts, adapted for games
 * played against Stockfish where the human's color is recorded directly on the
 * game (LocalCompletedGame.playerColor) rather than resolved from userId vs
 * whiteId/blackId like the server-side Prisma path.
 *
 * Color derivation: moveNumber parity — odd = white, even = black.
 * (moveNumber % 2 === 1) means the move was played by white.
 */
export function computeLocalSignals(games: LocalCompletedGame[]): PlayerSignals {
  const finished = games.filter((g) => g.moves.length > 0 && g.result !== null);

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
  let openingTimeSum = 0;
  let openingMoveCount = 0;

  for (const game of finished) {
    // Derive human moves by moveNumber parity:
    // odd moveNumber = white played it, even moveNumber = black played it
    const isWhite = game.playerColor === "w";
    const humanMoves = game.moves.filter(
      (mv) => (mv.moveNumber % 2 === 1) === isWhite
    );

    for (let i = 0; i < humanMoves.length; i++) {
      const move = humanMoves[i]!;
      const timeMs = move.timeSpentMs;

      totalTimeMs += timeMs;
      totalMoves++;
      allTimesMs.push(timeMs);

      if (move.san.includes("x")) totalCaptures++;

      // Opening = first 10 human moves (roughly moves 1-20 of the game)
      if (i < 10) {
        openingTimeSum += timeMs;
        openingMoveCount++;
      }
    }

    totalGameLength += game.moves.length;

    if (game.endReason === "resignation") {
      // Only count if this player was the one who resigned (i.e. they did not win)
      const humanWon =
        (game.playerColor === "w" && game.result === "white_win") ||
        (game.playerColor === "b" && game.result === "black_win");
      if (!humanWon) resignCount++;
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
