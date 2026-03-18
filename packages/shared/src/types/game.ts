// ============ Game Types ============

export type PieceColor = "w" | "b";

export type Square = string; // e.g. "e4", "d7"

export interface MoveData {
  /** UCI notation: "e2e4", "e7e8q" */
  from: Square;
  to: Square;
  promotion?: "q" | "r" | "b" | "n";
}

export interface MoveRecord {
  /** Move number (1-based, increments per half-move) */
  moveNumber: number;
  /** Standard Algebraic Notation: "Nf3", "O-O", "e8=Q" */
  san: string;
  /** Source square */
  from: Square;
  /** Destination square */
  to: Square;
  /** FEN after this move */
  fen: string;
  /** Milliseconds spent on this move */
  timeSpentMs: number;
  /** Server timestamp when move was received */
  timestamp: number;
}

// ============ Game Configuration ============

export type GameMode = "solo" | "local" | "online";

export type TimeControlPreset = "bullet" | "blitz" | "rapid" | "classical";

export interface TimeControl {
  /** Base time in seconds */
  base: number;
  /** Fischer increment in seconds */
  increment: number;
  /** Display label */
  label: string;
  preset: TimeControlPreset;
}

export interface GameConfig {
  mode: GameMode;
  timeControl: TimeControl;
  /** Stockfish difficulty 1-10 (solo mode only) */
  stockfishLevel?: number;
  /** Virtual currency stake (0 = no bet) */
  stake: number;
}

// ============ Game State ============

export type GameStatus =
  | "waiting" // Waiting for opponent (online)
  | "active" // In progress
  | "completed" // Finished normally
  | "abandoned" // Player disconnected / timed out
  | "cancelled"; // Cancelled before start

export type GameResult =
  | "white_win"
  | "black_win"
  | "draw";

export type EndReason =
  | "checkmate"
  | "stalemate"
  | "resignation"
  | "timeout"
  | "draw_agreement"
  | "insufficient_material"
  | "threefold_repetition"
  | "fifty_move_rule"
  | "abandoned"
  | "aborted";

export interface ClockState {
  whiteMs: number;
  blackMs: number;
  /** Which clock is running */
  activeColor: PieceColor | null;
  /** Server timestamp of last clock sync */
  lastSyncAt: number;
}

export interface PlayerInfo {
  id: string;
  username: string;
  rating: number;
  ratingDeviation: number;
  volatility: number;
  isAuthenticated: boolean;
}

export interface GameState {
  gameId: string;
  config: GameConfig;
  status: GameStatus;
  result: GameResult | null;
  endReason: EndReason | null;

  white: PlayerInfo | null;
  black: PlayerInfo | null;

  /** Current FEN */
  fen: string;
  /** Full move list */
  moves: MoveRecord[];
  /** Whose turn: "w" | "b" */
  turn: PieceColor;
  /** Current move number */
  moveCount: number;

  /** Clock state */
  clock: ClockState;

  /** Draw offer pending from which color */
  drawOfferFrom: PieceColor | null;

  /** Spectator count */
  spectatorCount: number;
}

// ============ Chat ============

export interface ChatMessage {
  /** Unique message ID (server-generated) */
  id: string;
  /** Sender color (null = system message) */
  sender: PieceColor | null;
  /** Sender display name */
  username: string;
  /** Message text */
  text: string;
  /** Server timestamp */
  timestamp: number;
}

// ============ Initial State ============

export const STARTING_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
