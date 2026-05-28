"use client";

import { useRef, useCallback } from "react";
import { ChessEngine } from "@/lib/chess/engine";
import { useGameStore } from "@/stores/game-store";
import type { MoveData } from "@blitzchill/shared";

export function useChessGame() {
  const engineRef = useRef<ChessEngine>(new ChessEngine());

  const updateFromEngine = useGameStore((s) => s.updateFromEngine);
  const resetGame = useGameStore((s) => s.resetGame);

  const syncState = useCallback(() => {
    const state = engineRef.current.getState();
    updateFromEngine(state);
  }, [updateFromEngine]);

  const makeMove = useCallback(
    (move: MoveData): boolean => {
      try {
        engineRef.current.makeMove(move);
        syncState();
        return true;
      } catch {
        return false;
      }
    },
    [syncState]
  );

  const undo = useCallback(() => {
    if (engineRef.current.undo()) {
      syncState();
      return true;
    }
    return false;
  }, [syncState]);

  const getLegalMovesForSquare = useCallback((square: string): string[] => {
    return engineRef.current.getLegalMovesForSquare(square);
  }, []);

  const isLegal = useCallback((move: MoveData): boolean => {
    return engineRef.current.isLegal(move);
  }, []);

  const getIllegalMoveReason = useCallback((move: MoveData): string => {
    return engineRef.current.getIllegalMoveReason(move);
  }, []);

  const isPromotion = useCallback((move: MoveData): boolean => {
    return engineRef.current.isPromotion(move);
  }, []);

  const newGame = useCallback(
    (fen?: string) => {
      engineRef.current = new ChessEngine(fen);
      resetGame();
      syncState();
    },
    [resetGame, syncState]
  );

  const endGame = useCallback(
    (loser: "w" | "b", reason: "resignation" | "timeout" | "abandoned") => {
      updateFromEngine({
        ...engineRef.current.getState(),
        isGameOver: true,
        result: loser === "w" ? "black_win" : "white_win",
        endReason: reason,
      });
    },
    [updateFromEngine]
  );

  return {
    makeMove,
    undo,
    getLegalMovesForSquare,
    isLegal,
    isPromotion,
    getIllegalMoveReason,
    newGame,
    endGame,
  };
}
