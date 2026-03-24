"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useOnlineGame } from "@/hooks/useOnlineGame";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { useGameStore } from "@/stores/game-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { createChessInstance } from "@blitzchill/shared";
import type { MoveData, PieceColor } from "@blitzchill/shared";
import type { Square as ChessSquare } from "chess.js";

/** Compute captured pieces from move history by replaying the game. */
function computeCaptured(moves: { from: string; to: string; promotion?: string }[]): { w: string[]; b: string[] } {
  try {
    const chess = createChessInstance();
    const captured: { w: string[]; b: string[] } = { w: [], b: [] };
    for (const m of moves) {
      const result = chess.move({ from: m.from, to: m.to, promotion: m.promotion as "q" | "r" | "b" | "n" | undefined });
      if (result && result.captured) {
        const capturingColor = result.color as PieceColor;
        if (capturingColor === "w") {
          captured.b.push(result.captured);
        } else {
          captured.w.push(result.captured);
        }
      }
    }
    return captured;
  } catch {
    return { w: [], b: [] };
  }
}

/**
 * Composition hook for online game logic.
 * Orchestrates: online game state, store sync, promotion, resign, sound.
 */
export function useOnlineGameLogic(gameId: string) {
  const online = useOnlineGame(gameId);
  const { game, playerColor, isOver, isCheck, makeMove: serverMakeMove } = online;

  const autoQueen = usePreferencesStore((s) => s.autoQueen);
  const confirmResignPref = usePreferencesStore((s) => s.confirmResign);

  const [confirmingResign, setConfirmingResign] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string } | null>(null);

  // Sound effects
  useSoundEffects();

  // Sync server state → Zustand store
  const updateFromEngine = useGameStore((s) => s.updateFromEngine);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setMode = useGameStore((s) => s.setMode);

  useEffect(() => { setMode("online"); }, [setMode]);

  useEffect(() => {
    if (playerColor) setPlayerColor(playerColor);
  }, [playerColor, setPlayerColor]);

  const captured = useMemo(() => {
    if (!game?.moves.length) return { w: [], b: [] };
    return computeCaptured(game.moves);
  }, [game?.moves]);

  useEffect(() => {
    if (!game) return;
    updateFromEngine({
      fen: game.fen,
      turn: game.turn,
      isCheck,
      isGameOver: game.status === "completed" || game.status === "abandoned",
      result: game.result,
      endReason: game.endReason,
      moves: game.moves,
      captured,
      lastMove: game.moves.length > 0
        ? { from: game.moves[game.moves.length - 1]!.from, to: game.moves[game.moves.length - 1]!.to }
        : null,
    });
  }, [game, isCheck, captured, updateFromEngine]);

  // Move handler with promotion detection
  const handleMove = useCallback(
    (move: MoveData): boolean => {
      if (move.promotion) {
        serverMakeMove(move);
        return true;
      }

      if (game?.fen) {
        try {
          const chess = createChessInstance(game.fen);
          const piece = chess.get(move.from as ChessSquare);
          if (piece?.type === "p") {
            const toRank = move.to[1];
            const isPromo = (piece.color === "w" && toRank === "8") ||
                           (piece.color === "b" && toRank === "1");
            if (isPromo) {
              if (autoQueen) {
                serverMakeMove({ ...move, promotion: "q" });
                return true;
              }
              setPendingPromotion({ from: move.from, to: move.to });
              return false;
            }
          }
        } catch {
          // Fall through to normal move
        }
      }

      serverMakeMove(move);
      return true;
    },
    [serverMakeMove, game?.fen, autoQueen],
  );

  const handlePromotionSelect = useCallback(
    (piece: "q" | "r" | "b" | "n") => {
      if (pendingPromotion) {
        serverMakeMove({ ...pendingPromotion, promotion: piece });
        setPendingPromotion(null);
      }
    },
    [pendingPromotion, serverMakeMove],
  );

  const getLegalMoves = useCallback((square: string): string[] => {
    if (!game?.fen) return [];
    try {
      const chess = createChessInstance(game.fen);
      return chess
        .moves({ square: square as ChessSquare, verbose: true })
        .map((m) => m.to);
    } catch {
      return [];
    }
  }, [game?.fen]);

  const handleResign = useCallback(() => {
    if (confirmResignPref) {
      setConfirmingResign(true);
    } else {
      online.resign();
    }
  }, [confirmResignPref, online]);

  const doResign = useCallback(() => {
    setConfirmingResign(false);
    online.resign();
  }, [online]);

  const isSpectator = playerColor === null;
  const isPlayerTurn = game?.turn === playerColor;
  const boardDisabled = isSpectator || !isPlayerTurn || isOver || pendingPromotion !== null;

  return {
    // Online state (passthrough)
    ...online,

    // Computed
    isSpectator,
    isPlayerTurn,
    boardDisabled,

    // Local UI state
    confirmingResign,
    setConfirmingResign,
    reviewMode,
    setReviewMode,
    pendingPromotion,
    setPendingPromotion,

    // Actions
    handleMove,
    handlePromotionSelect,
    getLegalMoves,
    handleResign,
    doResign,
  };
}
