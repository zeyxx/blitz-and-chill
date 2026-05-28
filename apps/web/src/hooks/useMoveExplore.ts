"use client";

import { useCallback, useState, useMemo } from "react";
import { useGameStore } from "@/stores/game-store";
import { ChessEngine } from "@/lib/chess/engine";
import type { MoveData } from "@blitzchill/shared";

/**
 * Manage move exploration: simulate sequences without committing.
 * Returns the FEN to display on board (real or simulated).
 */
export function useMoveExplore() {
  const [isExploring, setIsExploring] = useState(false);
  const [exploreMoves, setExploreMoves] = useState<MoveData[]>([]);

  const realFen = useGameStore((s) => s.fen);

  // Calculate FEN at current exploration position
  const exploreFen = useMemo(() => {
    if (!isExploring || exploreMoves.length === 0) return realFen;

    // Replay moves on a temporary engine to get FEN
    const tempEngine = new ChessEngine(realFen);
    for (const move of exploreMoves) {
      try {
        tempEngine.makeMove(move);
      } catch {
        break; // Invalid move in sequence
      }
    }
    return tempEngine.getState().fen;
  }, [isExploring, exploreMoves, realFen]);

  // Get legal moves in the current exploration position
  const getLegalMovesInExplore = useCallback(
    (square: string): string[] => {
      const engine = new ChessEngine(exploreFen);
      return engine.getLegalMovesForSquare(square);
    },
    [exploreFen]
  );

  const enterExplore = useCallback(() => {
    setIsExploring(true);
    setExploreMoves([]);
  }, []);

  const exitExplore = useCallback(() => {
    setIsExploring(false);
    setExploreMoves([]);
  }, []);

  const exploreMove = useCallback(
    (move: MoveData) => {
      if (!isExploring) return false;

      // Check if move is legal in current exploration position
      const legalMoves = getLegalMovesInExplore(move.from);
      if (!legalMoves.includes(move.to)) return false;

      setExploreMoves((prev) => [...prev, move]);
      return true;
    },
    [isExploring, getLegalMovesInExplore]
  );

  const undoExploreMove = useCallback(() => {
    setExploreMoves((prev) => prev.slice(0, -1));
  }, []);

  return {
    isExploring,
    exploreFen,
    exploreMoveCount: exploreMoves.length,
    canUndo: exploreMoves.length > 0,

    enterExplore,
    exitExplore,
    exploreMove,
    undoExploreMove,
  };
}
