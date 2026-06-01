"use client";

import { useState, useCallback, useMemo } from "react";
import { createChessInstance } from "@blitzchill/shared";
import type { MoveRecord } from "@blitzchill/shared";

/**
 * Hook for replaying game moves — navigate backward/forward through history.
 * Returns the FEN at the replayed position (or null if not in replay mode).
 */
export function useMoveReplay(moves: MoveRecord[]) {
  const [replayIndex, setReplayIndex] = useState<number | null>(null);

  // Calculate FEN at replayed position
  const replayFen = useMemo(() => {
    if (replayIndex === null || replayIndex < 0) return null;

    const chess = createChessInstance();
    for (let i = 0; i <= replayIndex && i < moves.length; i++) {
      const move = moves[i]!;
      try {
        // Replay by SAN: chess.js reconstructs promotions, castling and
        // captures from the canonical SAN. MoveRecord carries no promotion
        // piece, so replaying via {from,to} would throw on any promotion.
        chess.move(move.san);
      } catch {
        return null;
      }
    }
    return chess.fen();
  }, [moves, replayIndex]);

  const goToPreviousMove = useCallback(() => {
    setReplayIndex((prev) => {
      if (prev === null) {
        // Start replay from last move
        return moves.length - 1;
      }
      return Math.max(-1, prev - 1);
    });
  }, [moves.length]);

  const goToNextMove = useCallback(() => {
    setReplayIndex((prev) => {
      if (prev === null) return null;
      if (prev >= moves.length - 1) return null; // End replay
      return prev + 1;
    });
  }, [moves.length]);

  const exitReplay = useCallback(() => {
    setReplayIndex(null);
  }, []);

  const isReplaying = replayIndex !== null;
  const canGoBack = isReplaying && replayIndex! > -1;
  const canGoForward = isReplaying && replayIndex! < moves.length - 1;
  const replayMoveCount = isReplaying ? replayIndex! + 1 : 0;

  return {
    isReplaying,
    replayFen,
    replayIndex,
    replayMoveCount,
    canGoBack,
    canGoForward,
    goToPreviousMove,
    goToNextMove,
    exitReplay,
  };
}
