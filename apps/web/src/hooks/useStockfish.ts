"use client";

import { useRef, useEffect, useCallback } from "react";
import { Chess } from "chess.js";
import { getStockfishPool, destroyStockfishPool } from "@/lib/chess/stockfish-pool";
import { useGameStore } from "@/stores/game-store";
import type { MoveData } from "@blitzchill/shared";

interface UseStockfishOptions {
  makeMove: (move: MoveData) => boolean;
  enabled?: boolean;
}

/** Pick a random legal move as fallback when Stockfish is unavailable. */
function getRandomMove(fen: string): MoveData | null {
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) return null;
    const move = moves[Math.floor(Math.random() * moves.length)]!;
    return {
      from: move.from,
      to: move.to,
      promotion: move.promotion as MoveData["promotion"],
    };
  } catch {
    return null;
  }
}

export function useStockfish({ makeMove, enabled = true }: UseStockfishOptions) {
  const isInitialized = useRef(false);
  const initFailed = useRef(false);
  const makeMoveRef = useRef(makeMove);

  const fen = useGameStore((s) => s.fen);
  const turn = useGameStore((s) => s.turn);
  const playerColor = useGameStore((s) => s.playerColor);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const stockfishLevel = useGameStore((s) => s.stockfishLevel);
  const mode = useGameStore((s) => s.mode);
  const setThinking = useGameStore((s) => s.setThinking);

  // Keep ref in sync with latest makeMove to avoid dependency churn
  useEffect(() => {
    makeMoveRef.current = makeMove;
  }, [makeMove]);

  // Init shared Stockfish pool on mount
  useEffect(() => {
    if (mode !== "solo") return;

    const pool = getStockfishPool();
    initFailed.current = false;

    pool.init()
      .then(() => {
        isInitialized.current = true;
        pool.setLevel(stockfishLevel);
      })
      .catch((err) => {
        console.error("Failed to init Stockfish, using random moves:", err);
        initFailed.current = true;
      });

    return () => {
      destroyStockfishPool();
      isInitialized.current = false;
      initFailed.current = false;
    };
  }, [mode, stockfishLevel]);

  // Update level when it changes
  useEffect(() => {
    if (isInitialized.current) {
      getStockfishPool().setLevel(stockfishLevel);
    }
  }, [stockfishLevel]);

  // Trigger Stockfish when it's the AI's turn
  useEffect(() => {
    if (!enabled) return;
    if (mode !== "solo") return;
    if (isGameOver) return;
    if (turn === playerColor) return; // Player's turn
    const pool = getStockfishPool();
    if (!initFailed.current && !isInitialized.current) return;

    let cancelled = false;

    // If Stockfish init failed, fall back to random moves immediately
    if (initFailed.current || !pool.isReady) {
      setThinking(true);
      setTimeout(() => {
        if (cancelled) return;
        const randomMove = getRandomMove(fen);
        if (randomMove) makeMoveRef.current(randomMove);
        setThinking(false);
      }, 300);
      return () => { cancelled = true; };
    }

    setThinking(true);

    // Level 1 (onboarding bot): 40% random moves for a beatable first opponent
    const useRandomMisplay = stockfishLevel === 1 && Math.random() < 0.4;

    if (useRandomMisplay) {
      setTimeout(() => {
        if (cancelled) return;
        const randomMove = getRandomMove(fen);
        if (randomMove) makeMoveRef.current(randomMove);
        setThinking(false);
      }, 300 + Math.random() * 400);
      return () => { cancelled = true; };
    }

    pool.getBestMove(fen)
      .then((bestMove) => {
        if (cancelled) return;

        // Parse UCI move (e.g., "e2e4" or "e7e8q")
        const from = bestMove.slice(0, 2);
        const to = bestMove.slice(2, 4);
        const promotion = bestMove.length > 4 ? (bestMove[4] as "q" | "r" | "b" | "n") : undefined;

        makeMoveRef.current({ from, to, promotion });
        setThinking(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Stockfish error, falling back to random move:", err);

        // Fallback: play a random legal move
        const randomMove = getRandomMove(fen);
        if (randomMove) {
          makeMoveRef.current(randomMove);
        }
        setThinking(false);
      });

    return () => {
      cancelled = true;
      pool.stop();
      setThinking(false);
    };
  }, [fen, turn, playerColor, isGameOver, mode, setThinking, enabled]);

  const stopThinking = useCallback(() => {
    getStockfishPool().stop();
    setThinking(false);
  }, [setThinking]);

  return { stopThinking };
}
