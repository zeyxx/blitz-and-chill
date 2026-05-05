"use client";

import { useEffect, useRef } from "react";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { buildLocalCompletedGame } from "@/lib/chess-personality/local-games/record-on-transition";
import type { GameResult, EndReason, MoveRecord, PieceColor } from "@blitzchill/shared";

interface UseOnlineGameRecordArgs {
  gameId: string;
  isGameOver: boolean;
  moves: MoveRecord[];
  result: GameResult | null;
  endReason: EndReason | null;
  playerColor: PieceColor | null;
}

/**
 * Mirror of useSoloGame's local-games persistence effect, adapted for online
 * games: writes the completed game to useLocalGamesStore exactly once on the
 * false→true `isGameOver` transition. Spectators (playerColor === null) are
 * skipped — only the participants record the game in their own store.
 *
 * The cumulative counter feeds the Personality Card (any chess played counts)
 * and gates the Mint CTA on the game-over screen.
 */
export function useOnlineGameRecord({
  gameId,
  isGameOver,
  moves,
  result,
  endReason,
  playerColor,
}: UseOnlineGameRecordArgs): void {
  const recordGame = useLocalGamesStore((s) => s.recordGame);
  const prevGameOverRef = useRef(false);

  useEffect(() => {
    if (isGameOver && !prevGameOverRef.current && playerColor !== null) {
      const game = buildLocalCompletedGame(
        {
          isGameOver,
          moves,
          result,
          endReason,
          playerColor,
          mode: "online",
          onlineGameId: gameId,
        },
        Date.now(),
        crypto.randomUUID(),
      );
      recordGame(game);
    }
    prevGameOverRef.current = isGameOver;
  }, [isGameOver, moves, result, endReason, playerColor, gameId, recordGame]);
}
