"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { StockfishManager } from "@/lib/chess/stockfish-manager";
import type { EvalResult } from "@/lib/chess/stockfish-manager";
import { useGameStore } from "@/stores/game-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { classifyMove, scoreToCP, normalizeToWhite, moveToUCI } from "@/lib/chess/move-classifier";
import type { MoveClassification, EngineScore } from "@blitzchill/shared";

export interface MoveCoachingInfo {
  moveIndex: number;
  classification: MoveClassification;
  cpLoss: number;
}

/**
 * Coaching hook for solo play.
 * After each player move, evaluates the position before and after
 * to classify the move (brilliant/best/good/inaccuracy/mistake/blunder).
 * Also provides a "hint" feature showing the best move.
 */
export function useCoaching() {
  const sfRef = useRef<StockfishManager | null>(null);
  const isInitRef = useRef(false);
  const prevMoveCountRef = useRef(0);

  const moves = useGameStore((s) => s.moves);
  const playerColor = useGameStore((s) => s.playerColor);
  const mode = useGameStore((s) => s.mode);
  const fen = useGameStore((s) => s.fen);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const coachingMode = usePreferencesStore((s) => s.coachingMode);

  const [classifications, setClassifications] = useState<Map<number, MoveCoachingInfo>>(new Map());
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  // Init a separate Stockfish instance for coaching (don't interfere with the AI player)
  useEffect(() => {
    if (mode !== "solo" || coachingMode === "off") return;

    const sf = new StockfishManager();
    sfRef.current = sf;

    sf.init()
      .then(() => { isInitRef.current = true; })
      .catch(() => { isInitRef.current = false; });

    return () => {
      sf.destroy();
      sfRef.current = null;
      isInitRef.current = false;
    };
  }, [mode, coachingMode]);

  // After each player move, evaluate the position
  useEffect(() => {
    if (coachingMode === "off") return;
    if (mode !== "solo") return;
    if (!sfRef.current || !isInitRef.current) return;

    const currentCount = moves.length;
    const prevCount = prevMoveCountRef.current;
    prevMoveCountRef.current = currentCount;

    if (currentCount <= prevCount || currentCount === 0) return;

    // Only classify the player's moves (not the AI's)
    const lastMoveIndex = currentCount - 1;
    const isPlayerMove = playerColor === "w" ? lastMoveIndex % 2 === 0 : lastMoveIndex % 2 === 1;

    if (!isPlayerMove) return;
    if (currentCount < 2) return; // Need at least 2 positions to compare

    const lastMove = moves[lastMoveIndex]!;
    const prevMove = moves[lastMoveIndex - 1];

    // Get the FEN before the player's move (= after opponent's last move)
    const fenBefore = prevMove ? prevMove.fen : "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const fenAfter = lastMove.fen;

    const sf = sfRef.current;
    let cancelled = false;

    setIsEvaluating(true);

    // Evaluate sequentially — a single worker can only handle one `go` at a time
    sf.evaluate(fenBefore, 12)
      .then((evalBefore) => {
        if (cancelled) return Promise.reject(new Error("cancelled"));
        return sf.evaluate(fenAfter, 12).then((evalAfter) => ({ evalBefore, evalAfter }));
      })
      .then(({ evalBefore, evalAfter }) => {
        if (cancelled) return;

        const isWhiteMove = lastMoveIndex % 2 === 0;

        const scoreBefore: EngineScore = normalizeToWhite(evalBefore.score, isWhiteMove);
        const scoreAfter: EngineScore = normalizeToWhite(evalAfter.score, !isWhiteMove);

        const cpBefore = scoreToCP(scoreBefore);
        const cpAfter = scoreToCP(scoreAfter);
        const cpLoss = Math.max(0, isWhiteMove ? cpBefore - cpAfter : cpAfter - cpBefore);

        const playedUCI = moveToUCI(lastMove);
        const isTopEngine = playedUCI === evalBefore.bestMove;

        const classification = classifyMove(cpLoss, isTopEngine);

        setClassifications((prev) => {
          const next = new Map(prev);
          next.set(lastMoveIndex, { moveIndex: lastMoveIndex, classification, cpLoss });
          return next;
        });
        setIsEvaluating(false);
      })
      .catch(() => {
        if (!cancelled) setIsEvaluating(false);
      });

    return () => { cancelled = true; };
  }, [moves, playerColor, mode, coachingMode]);

  // Hint: get the best move for the current position
  const requestHint = useCallback(() => {
    if (!sfRef.current || !isInitRef.current) return;
    if (isGameOver) return;

    setIsEvaluating(true);
    sfRef.current.evaluate(fen, 14)
      .then((result) => {
        const from = result.bestMove.slice(0, 2);
        const to = result.bestMove.slice(2, 4);
        setHintMove({ from, to });
        setIsEvaluating(false);
      })
      .catch(() => {
        setIsEvaluating(false);
      });
  }, [fen, isGameOver]);

  // Clear hint when a move is made
  useEffect(() => {
    setHintMove(null);
  }, [moves.length]);

  return {
    classifications,
    hintMove,
    isEvaluating,
    requestHint,
    coachingMode,
  };
}
