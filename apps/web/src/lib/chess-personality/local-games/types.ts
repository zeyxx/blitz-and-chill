import type {
  MoveRecord,
  PieceColor,
  GameResult,
  EndReason,
} from "@blitzchill/shared";

/**
 * Represents a completed local game stored in browser storage. Covers both
 * solo (vs Stockfish) and online (vs human) games — the latter contribute to
 * the same cumulative counter so the personality classifier is fed honestly.
 */
export interface LocalCompletedGame {
  /** Unique identifier for this game */
  id: string;
  /** Timestamp when game was completed (milliseconds since epoch) */
  completedAt: number;
  /** Full sequence of moves played in the game */
  moves: MoveRecord[];
  /** Outcome of the game: "white_win" | "black_win" | "draw" | null */
  result: GameResult | null;
  /** Specific reason game ended: checkmate, timeout, resignation, etc. | null */
  endReason: EndReason | null;
  /** Color played by the user: "w" for white or "b" for black */
  playerColor: PieceColor;
  /** Game mode discriminator. Defaults to "solo" for backward compat. */
  mode?: "solo" | "online";
  /** Stockfish difficulty 1-20 (solo only — undefined for online games). */
  stockfishLevel?: number;
  /** Online game id (also doubles as challenge session anchor for QR flow). */
  onlineGameId?: string;
}

/**
 * State container for the local games store.
 */
export interface LocalGamesStoreState {
  /** Array of completed local games */
  games: LocalCompletedGame[];
}

/** LocalStorage key for persisting local games */
export const STORAGE_KEY = "bc:local-games:v1";

/** Current version of the local games storage schema */
export const STORAGE_VERSION = 1;

/** Maximum number of local games to retain before oldest are pruned */
export const MAX_GAMES_KEPT = 100;
