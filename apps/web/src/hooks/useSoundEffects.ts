"use client";

import { useEffect, useRef } from "react";
import { useGameStore } from "@/stores/game-store";
import { playSound } from "@/lib/sounds/sound-manager";
import type { MoveRecord } from "@blitzchill/shared";

/**
 * Plays sound effects in reaction to game state changes.
 * Drop this hook into any game page — it reads from the global game store.
 */
export function useSoundEffects() {
  const moves = useGameStore((s) => s.moves);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const isCheck = useGameStore((s) => s.isCheck);

  const prevMoveCountRef = useRef(moves.length);
  const prevGameOverRef = useRef(isGameOver);

  useEffect(() => {
    const prevCount = prevMoveCountRef.current;
    const currentCount = moves.length;
    prevMoveCountRef.current = currentCount;

    // No new move — skip
    if (currentCount <= prevCount || currentCount === 0) return;

    const lastMove: MoveRecord | undefined = moves[currentCount - 1];
    if (!lastMove) return;

    // Determine sound from move properties
    const san = lastMove.san;

    if (isCheck) {
      playSound("check");
    } else if (san.includes("O-O")) {
      playSound("castle");
    } else if (san.includes("x")) {
      playSound("capture");
    } else {
      playSound("move");
    }
  }, [moves, isCheck]);

  // Game end sound
  useEffect(() => {
    if (isGameOver && !prevGameOverRef.current) {
      playSound("gameEnd");
    }
    prevGameOverRef.current = isGameOver;
  }, [isGameOver]);
}
