// apps/web/src/lib/chess-personality/local-games/record-on-transition.ts
//
// Pure utility for building a LocalCompletedGame from a game-store snapshot.
// Extracted from useSoloGame to enable unit testing without React rendering.
// (renderHook is broken under jsdom + React 19.2 in this repo — see test file.)

import type { MoveRecord, PieceColor, GameResult, EndReason } from "@blitzchill/shared";
import type { LocalCompletedGame } from "./types";

/**
 * Minimal snapshot of game-store fields needed to record a completed game.
 * Matches the fields read by useSoloGame's persistence effect.
 */
export interface GameSnapshot {
  isGameOver: boolean;
  moves: MoveRecord[];
  result: GameResult | null;
  endReason: EndReason | null;
  playerColor: PieceColor;
  /** Solo only — pass undefined for online games. */
  stockfishLevel?: number;
  /** Solo defaults to "solo" if omitted. */
  mode?: "solo" | "online";
  /** Optional — when mode === "online". */
  onlineGameId?: string;
}

/**
 * Build a LocalCompletedGame from a store snapshot.
 * Pure function — no side effects. Caller is responsible for generating
 * a unique id and passing Date.now() as `now`.
 */
export function buildLocalCompletedGame(
  snap: GameSnapshot,
  now: number,
  id: string,
): LocalCompletedGame {
  return {
    id,
    completedAt: now,
    moves: snap.moves,
    result: snap.result,
    endReason: snap.endReason,
    playerColor: snap.playerColor,
    mode: snap.mode ?? "solo",
    stockfishLevel: snap.stockfishLevel,
    onlineGameId: snap.onlineGameId,
  };
}
