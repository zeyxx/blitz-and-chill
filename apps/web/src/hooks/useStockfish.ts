"use client";

import { useRef, useEffect, useCallback } from "react";
import { Chess } from "chess.js";
import { StockfishManager } from "@/lib/chess/stockfish-manager";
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
  const sfRef = useRef<StockfishManager | null>(null);
  const isInitialized = useRef(false);
  const initFailed = useRef(false);

  const fen = useGameStore((s) => s.fen);
  const turn = useGameStore((s) => s.turn);
  const playerColor = useGameStore((s) => s.playerColor);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const stockfishLevel = useGameStore((s) => s.stockfishLevel);
  const mode = useGameStore((s) => s.mode);
  const setThinking = useGameStore((s) => s.setThinking);

  // Init Stockfish on mount
  useEffect(() => {
    if (mode !== "solo") return;

    const sf = new StockfishManager();
    sfRef.current = sf;
    initFailed.current = false;

    sf.init()
      .then(() => {
        isInitialized.current = true;
        sf.setLevel(stockfishLevel);
      })
      .catch((err) => {
        console.error("Failed to init Stockfish, using random moves:", err);
        initFailed.current = true;
      });

    return () => {
      sf.destroy();
      sfRef.current = null;
      isInitialized.current = false;
      initFailed.current = false;
    };
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update level when it changes
  useEffect(() => {
    if (sfRef.current && isInitialized.current) {
      sfRef.current.setLevel(stockfishLevel);
    }
  }, [stockfishLevel]);

  // Trigger Stockfish when it's the AI's turn
  useEffect(() => {
    if (!enabled) return;
    if (mode !== "solo") return;
    if (isGameOver) return;
    if (turn === playerColor) return; // Player's turn
    if (!initFailed.current && (!sfRef.current || !isInitialized.current)) return;

    let cancelled = false;

    // If Stockfish init failed, fall back to random moves immediately
    if (initFailed.current || !sfRef.current) {
      setThinking(true);
      setTimeout(() => {
        if (cancelled) return;
        const randomMove = getRandomMove(fen);
        if (randomMove) makeMove(randomMove);
        setThinking(false);
      }, 300);
      return () => { cancelled = true; };
    }

    const sf = sfRef.current;

    setThinking(true);

    sf.getBestMove(fen)
      .then((bestMove) => {
        if (cancelled) return;

        // Parse UCI move (e.g., "e2e4" or "e7e8q")
        const from = bestMove.slice(0, 2);
        const to = bestMove.slice(2, 4);
        const promotion = bestMove.length > 4 ? (bestMove[4] as "q" | "r" | "b" | "n") : undefined;

        makeMove({ from, to, promotion });
        setThinking(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Stockfish error, falling back to random move:", err);

        // Fallback: play a random legal move
        const randomMove = getRandomMove(fen);
        if (randomMove) {
          makeMove(randomMove);
        }
        setThinking(false);
      });

    return () => {
      cancelled = true;
      sf.stop();
      setThinking(false);
    };
  }, [fen, turn, playerColor, isGameOver, mode, makeMove, setThinking, enabled]);

  const stopThinking = useCallback(() => {
    sfRef.current?.stop();
    setThinking(false);
  }, [setThinking]);

  return { stopThinking };
}
