"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Chess } from "chess.js";
import { trackEvent } from "@/lib/analytics/track";

interface PuzzleData {
  id: string;
  fen: string;
  moves: string;
  rating: number;
  themes: string;
}

type PuzzleStatus = "loading" | "playing" | "correct" | "solved" | "failed" | "error";

interface AttemptResult {
  newRating: number;
  ratingChange: number;
  rd: number;
  currentStreak: number;
}

export function usePuzzle(puzzleData: PuzzleData | null) {
  const chessRef = useRef(new Chess());
  const [fen, setFen] = useState<string>("");
  const [status, setStatus] = useState<PuzzleStatus>("loading");
  const [moveIndex, setMoveIndex] = useState(0);
  const [solutionMoves, setSolutionMoves] = useState<string[]>([]);
  const [boardOrientation, setBoardOrientation] = useState<"white" | "black">("white");
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const mountedRef = useRef(true);
  const timeoutIdsRef = useRef<NodeJS.Timeout[]>([]);

  // Initialize mounted state and cleanup timeouts
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      timeoutIdsRef.current.forEach(id => clearTimeout(id));
      timeoutIdsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!puzzleData) return;

    const chess = new Chess(puzzleData.fen);
    const moves = puzzleData.moves.trim().split(" ").filter(Boolean);

    // First move is the opponent's "challenge move"
    if (moves.length > 0) {
      chess.move({ from: moves[0]!.slice(0, 2), to: moves[0]!.slice(2, 4), promotion: moves[0]![4] });
    }

    // Player plays the opposite color from the first mover
    const firstMoverColor = puzzleData.fen.includes(" b ") ? "black" : "white";
    setBoardOrientation(firstMoverColor === "white" ? "black" : "white");

    chessRef.current = chess;
    setSolutionMoves(moves);
    setMoveIndex(1);
    setFen(chess.fen());
    setStatus("playing");
    startTimeRef.current = Date.now();
  }, [puzzleData]);

  const handleMove = useCallback(
    (from: string, to: string, promotion?: string): boolean => {
      if (status !== "playing" && status !== "correct") return false;

      const expected = solutionMoves[moveIndex];
      if (!expected) return false;

      const expectedFrom = expected.slice(0, 2);
      const expectedTo = expected.slice(2, 4);
      const expectedPromotion = expected[4];

      const isCorrect =
        from === expectedFrom &&
        to === expectedTo &&
        (!expectedPromotion || (promotion ?? "q") === expectedPromotion);

      if (!isCorrect) {
        setStatus("failed");
        submitAttempt(puzzleData!.id, false);
        return false;
      }

      const chess = chessRef.current;
      chess.move({ from, to, promotion: promotion ?? expectedPromotion ?? undefined });
      const nextIndex = moveIndex + 1;

      // Check if puzzle is complete
      if (nextIndex >= solutionMoves.length) {
        setFen(chess.fen());
        setStatus("solved");
        submitAttempt(puzzleData!.id, true);
        return true;
      }

      // Apply opponent's response
      const opponentMove = solutionMoves[nextIndex];
      if (opponentMove) {
        const timeoutId = setTimeout(() => {
          if (!mountedRef.current) return;
          chess.move({
            from: opponentMove.slice(0, 2),
            to: opponentMove.slice(2, 4),
            promotion: opponentMove[4] ?? undefined,
          });
          setFen(chess.fen());
          setMoveIndex(nextIndex + 1);
          setStatus("correct");
          const statusTimeoutId = setTimeout(() => {
            if (mountedRef.current) setStatus("playing");
          }, 600);
          timeoutIdsRef.current.push(statusTimeoutId);
        }, 400);
        timeoutIdsRef.current.push(timeoutId);
      }

      setFen(chess.fen());
      setMoveIndex(nextIndex);
      return true;
    },
    [status, solutionMoves, moveIndex, puzzleData],
  );

  const getLegalMoves = useCallback(
    (square: string): string[] => {
      if (status !== "playing") return [];
      return chessRef.current
        .moves({ square: square as Parameters<Chess["moves"]>[0]["square"], verbose: true })
        .map((m) => m.to);
    },
    [status],
  );

  async function submitAttempt(puzzleId: string, success: boolean) {
    const timeMs = Date.now() - startTimeRef.current;
    trackEvent("puzzle_attempted", { success, timeMs });
    try {
      const res = await fetch("/api/puzzles/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ puzzleId, success, timeMs }),
      });
      if (res.ok) {
        const data = await res.json() as AttemptResult;
        if (mountedRef.current) setAttemptResult(data);
      }
    } catch {
      // non-blocking: unauthenticated users can still play
    }
  }

  return { fen, status, boardOrientation, handleMove, getLegalMoves, attemptResult, moveIndex, solutionMoves };
}
