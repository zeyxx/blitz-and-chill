import type {
  MoveData,
  GameState,
  GameResult,
  EndReason,
  ClockState,
  PieceColor,
  TimeControl,
  PlayerInfo,
  MoveRecord,
  ChatMessage,
} from "./game";

// ============ Socket.IO Typed Events ============

// --- Move result acknowledged to the sender ---
export interface MoveResult {
  valid: boolean;
  /** Populated on success */
  fen?: string;
  san?: string;
  clock?: ClockState;
  /** Error code on failure */
  error?: "illegal_move" | "not_your_turn" | "game_over" | "invalid_data";
}

// --- Client -> Server ---
export interface ClientToServerEvents {
  /** Create a new game room (challenge link flow) */
  "game:create": (
    data: { timeControl: TimeControl },
    ack: (result: { gameId: string }) => void
  ) => void;

  /** Join a game room (player or spectator) */
  "game:join": (
    data: { gameId: string },
    ack: (state: GameState | null) => void
  ) => void;

  /** Submit a move */
  "game:move": (data: MoveData, ack: (result: MoveResult) => void) => void;

  /** Resign the game */
  "game:resign": () => void;

  /** Offer a draw */
  "game:draw:offer": () => void;

  /** Accept a draw offer */
  "game:draw:accept": () => void;

  /** Decline a draw offer */
  "game:draw:decline": () => void;

  /** Join matchmaking queue */
  "matchmaking:join": (data: {
    timeControl: TimeControl;
    stake?: number;
  }) => void;

  /** Leave matchmaking queue */
  "matchmaking:leave": () => void;

  /** Send a chat message */
  "game:chat:send": (data: { text: string }) => void;
}

// --- Server -> Client ---
export interface ServerToClientEvents {
  /** Full game state (on join or resync) */
  "game:state": (state: GameState) => void;

  /** A move was made (broadcast to room) */
  "game:moved": (data: {
    move: MoveRecord;
    fen: string;
    turn: PieceColor;
    clock: ClockState;
  }) => void;

  /** Game ended */
  "game:over": (data: {
    result: GameResult;
    reason: EndReason;
    whiteRatingChange?: number;
    blackRatingChange?: number;
  }) => void;

  /** Draw offered by opponent */
  "game:draw:offered": (data: { from: PieceColor }) => void;

  /** Draw offer was declined */
  "game:draw:declined": () => void;

  /** Opponent disconnected */
  "game:opponent:disconnected": (data: { gracePeriodMs: number }) => void;

  /** Opponent reconnected */
  "game:opponent:reconnected": () => void;

  /** Server clock sync (periodic) */
  "game:clock": (clock: ClockState) => void;

  /** Spectator count changed */
  "game:spectators": (data: { count: number }) => void;

  /** Error */
  "game:error": (data: { code: string; message: string }) => void;

  /** Match found */
  "matchmaking:found": (data: {
    gameId: string;
    opponent: PlayerInfo;
    yourColor: PieceColor;
    timeControl: TimeControl;
  }) => void;

  /** Queued confirmation */
  "matchmaking:queued": (data: { position: number }) => void;

  /** Removed from queue */
  "matchmaking:cancelled": (data: { reason: string }) => void;

  /** Chat message received */
  "game:chat:message": (message: ChatMessage) => void;
}
