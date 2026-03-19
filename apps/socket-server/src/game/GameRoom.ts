import { Chess } from "chess.js";
import {
  createChessInstance,
  applyMove,
  getGameStatus,
  getCurrentTurn,
} from "@blitzchill/shared";
import type {
  MoveData,
  MoveRecord,
  GameState,
  GameConfig,
  GameStatus,
  GameResult,
  EndReason,
  ClockState,
  PieceColor,
  PlayerInfo,
} from "@blitzchill/shared";
import type { MoveResult } from "@blitzchill/shared";

interface Player {
  socketId: string;
  info: PlayerInfo;
}

import { DISCONNECT_GRACE_MS, MAX_TOTAL_GRACE_MS } from "../constants.js";

/**
 * Manages a single chess game: players, chess.js state, clock, draw offers.
 * Authoritative source of truth — clients validate optimistically,
 * server validates authoritatively.
 */
export class GameRoom {
  readonly id: string;
  readonly config: GameConfig;
  readonly createdAt: number = Date.now();

  private chess: Chess;
  private _status: GameStatus = "waiting";
  private _result: GameResult | null = null;
  private _endReason: EndReason | null = null;
  private _drawOfferFrom: PieceColor | null = null;

  private _white: Player | null = null;
  private _black: Player | null = null;
  private moves: MoveRecord[] = [];
  private spectators = new Set<string>();

  // Clock
  private whiteMs: number;
  private blackMs: number;
  private lastTickAt: number = 0;
  private clockInterval: ReturnType<typeof setInterval> | null = null;

  // Disconnect handling
  private disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private totalGraceUsed = new Map<string, number>(); // socketId → ms of grace used
  private disconnectStarted = new Map<string, number>(); // socketId → timestamp

  // Move idempotence: cache last successful result per socket
  private lastMoveResult = new Map<string, { moveCount: number; result: MoveResult }>();

  // Callbacks for emitting events
  onMove?: (move: MoveRecord, fen: string, turn: PieceColor, clock: ClockState) => void;
  onGameOver?: (result: GameResult, reason: EndReason) => void;
  onDrawOffered?: (from: PieceColor) => void;
  onDrawDeclined?: () => void;
  onClockSync?: (clock: ClockState) => void;
  onDisconnect?: (socketId: string, gracePeriodMs: number) => void;
  onReconnect?: (socketId: string) => void;
  onSpectators?: (count: number) => void;

  constructor(id: string, config: GameConfig) {
    this.id = id;
    this.config = config;
    this.chess = createChessInstance();
    this.whiteMs = config.timeControl.base * 1000;
    this.blackMs = config.timeControl.base * 1000;
  }

  get status(): GameStatus { return this._status; }
  get result(): GameResult | null { return this._result; }
  get white(): Player | null { return this._white; }
  get black(): Player | null { return this._black; }
  get spectatorCount(): number { return this.spectators.size; }

  /** Add a player. Returns their assigned color, or null if room is full. */
  addPlayer(socketId: string, info: PlayerInfo): PieceColor | null {
    // Reconnecting player?
    if (this._white?.socketId === socketId) return "w";
    if (this._black?.socketId === socketId) return "b";

    if (!this._white) {
      this._white = { socketId, info };
      return "w";
    }
    if (!this._black) {
      this._black = { socketId, info };
      this.startGame();
      return "b";
    }
    return null; // Room full — join as spectator
  }

  /** Add a spectator. */
  addSpectator(socketId: string): void {
    this.spectators.add(socketId);
    this.onSpectators?.(this.spectators.size);
  }

  /** Remove a spectator. */
  removeSpectator(socketId: string): void {
    this.spectators.delete(socketId);
    this.onSpectators?.(this.spectators.size);
  }

  /** Get the color of a player by socket ID, or null if spectator. */
  getPlayerColor(socketId: string): PieceColor | null {
    if (this._white?.socketId === socketId) return "w";
    if (this._black?.socketId === socketId) return "b";
    return null;
  }

  /** Find a player slot by authenticated userId. Returns the old socketId and color, or null. */
  findPlayerByUserId(userId: string): { oldSocketId: string; color: PieceColor } | null {
    if (this._white && this._white.info.id === userId) {
      return { oldSocketId: this._white.socketId, color: "w" };
    }
    if (this._black && this._black.info.id === userId) {
      return { oldSocketId: this._black.socketId, color: "b" };
    }
    return null;
  }

  /** Process a move. Returns MoveResult for the ack callback. */
  makeMove(socketId: string, move: MoveData): MoveResult {
    if (this._status !== "active") {
      return { valid: false, error: "game_over" };
    }

    const color = this.getPlayerColor(socketId);
    if (!color) {
      return { valid: false, error: "not_your_turn" };
    }

    const turn = getCurrentTurn(this.chess);
    if (color !== turn) {
      // Idempotence: if this socket's last successful move matches current
      // state, return cached result (handles ack-lost retries)
      const cached = this.lastMoveResult.get(socketId);
      if (cached && cached.moveCount === this.moves.length) {
        return cached.result;
      }
      return { valid: false, error: "not_your_turn" };
    }

    // Validate and apply the move
    let san: string;
    let fen: string;
    try {
      const result = applyMove(this.chess, move);
      san = result.san;
      fen = result.fen;
    } catch {
      return { valid: false, error: "illegal_move" };
    }

    // Update clock
    const now = Date.now();
    if (this.moves.length > 0) {
      // Deduct time from the player who just moved
      const elapsed = now - this.lastTickAt;
      if (turn === "w") {
        this.whiteMs -= elapsed;
      } else {
        this.blackMs -= elapsed;
      }

      // Apply increment
      const incMs = this.config.timeControl.increment * 1000;
      if (turn === "w") {
        this.whiteMs += incMs;
      } else {
        this.blackMs += incMs;
      }
    }
    this.lastTickAt = now;

    // Record the move
    const timeSpentMs = this.moves.length > 0
      ? now - this.moves[this.moves.length - 1]!.timestamp
      : 0;

    const record: MoveRecord = {
      moveNumber: this.moves.length + 1,
      san,
      from: move.from,
      to: move.to,
      fen,
      timeSpentMs,
      timestamp: now,
    };
    this.moves.push(record);

    // Clear draw offer after any move (standard chess: making a move implicitly declines)
    if (this._drawOfferFrom !== null) {
      this._drawOfferFrom = null;
      this.onDrawDeclined?.();
    }

    const clock = this.getClockState();

    // Check for game end (checkmate, stalemate, etc.)
    const status = getGameStatus(this.chess);
    if (status.isOver) {
      this.endGame(status.result!, status.endReason!);
    }

    // Emit move event
    this.onMove?.(record, fen, getCurrentTurn(this.chess), clock);

    const result: MoveResult = { valid: true, fen, san, clock };
    // Cache for idempotence (ack-lost retry protection)
    this.lastMoveResult.set(socketId, { moveCount: this.moves.length, result });
    return result;
  }

  /** Handle resignation. */
  resign(socketId: string): void {
    if (this._status !== "active") return;
    const color = this.getPlayerColor(socketId);
    if (!color) return;

    const result: GameResult = color === "w" ? "black_win" : "white_win";
    this.endGame(result, "resignation");
  }

  /** Offer a draw. */
  offerDraw(socketId: string): void {
    if (this._status !== "active") return;
    const color = this.getPlayerColor(socketId);
    if (!color) return;

    // Can't offer draw to yourself
    if (this._drawOfferFrom === color) return;

    this._drawOfferFrom = color;
    this.onDrawOffered?.(color);
  }

  /** Accept a draw offer. */
  acceptDraw(socketId: string): void {
    if (this._status !== "active" || !this._drawOfferFrom) return;
    const color = this.getPlayerColor(socketId);
    if (!color) return;

    // Can only accept the OTHER player's offer
    if (color === this._drawOfferFrom) return;

    this.endGame("draw", "draw_agreement");
  }

  /** Decline a draw offer. */
  declineDraw(socketId: string): void {
    if (!this._drawOfferFrom) return;
    const color = this.getPlayerColor(socketId);
    if (!color || color === this._drawOfferFrom) return;

    this._drawOfferFrom = null;
    this.onDrawDeclined?.();
  }

  /** Handle a player disconnecting. Starts grace period. */
  handleDisconnect(socketId: string): void {
    const color = this.getPlayerColor(socketId);
    if (!color || this._status !== "active") return;

    // Check if total grace time exhausted
    const used = this.totalGraceUsed.get(socketId) ?? 0;
    if (used >= MAX_TOTAL_GRACE_MS) {
      const result: GameResult = color === "w" ? "black_win" : "white_win";
      this.endGame(result, "abandoned");
      return;
    }

    const remaining = Math.min(DISCONNECT_GRACE_MS, MAX_TOTAL_GRACE_MS - used);
    this.onDisconnect?.(socketId, remaining);
    this.disconnectStarted.set(socketId, Date.now());

    const timer = setTimeout(() => {
      this.disconnectTimers.delete(socketId);
      this.disconnectStarted.delete(socketId);
      if (this._status === "active") {
        const result: GameResult = color === "w" ? "black_win" : "white_win";
        this.endGame(result, "abandoned");
      }
    }, remaining);

    this.disconnectTimers.set(socketId, timer);
  }

  /** Handle a player reconnecting. Cancels grace period. */
  handleReconnect(socketId: string, newSocketId: string): void {
    // Update socket ID
    if (this._white?.socketId === socketId) {
      this._white.socketId = newSocketId;
    } else if (this._black?.socketId === socketId) {
      this._black.socketId = newSocketId;
    }

    // Track how much grace time was used this cycle
    const startedAt = this.disconnectStarted.get(socketId);
    if (startedAt) {
      const elapsed = Date.now() - startedAt;
      const prev = this.totalGraceUsed.get(socketId) ?? 0;
      this.totalGraceUsed.set(socketId, prev + elapsed);
      this.disconnectStarted.delete(socketId);
    }

    const timer = this.disconnectTimers.get(socketId);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(socketId);
    }

    // Migrate tracking to new socket ID
    const graceUsed = this.totalGraceUsed.get(socketId);
    if (graceUsed !== undefined) {
      this.totalGraceUsed.delete(socketId);
      this.totalGraceUsed.set(newSocketId, graceUsed);
    }

    // Migrate idempotence cache to new socket ID
    const cached = this.lastMoveResult.get(socketId);
    if (cached) {
      this.lastMoveResult.delete(socketId);
      this.lastMoveResult.set(newSocketId, cached);
    }

    this.onReconnect?.(newSocketId);
  }

  /** Get the full game state for broadcasting. */
  getState(): GameState {
    return {
      gameId: this.id,
      config: this.config,
      status: this._status,
      result: this._result,
      endReason: this._endReason,
      white: this._white?.info ?? null,
      black: this._black?.info ?? null,
      fen: this.chess.fen(),
      moves: [...this.moves],
      turn: getCurrentTurn(this.chess),
      moveCount: this.moves.length,
      clock: this.getClockState(),
      drawOfferFrom: this._drawOfferFrom,
      spectatorCount: this.spectators.size,
    };
  }

  /** Get current clock state with live elapsed deduction. */
  getClockState(): ClockState {
    const now = Date.now();
    let wMs = this.whiteMs;
    let bMs = this.blackMs;

    // Deduct elapsed time since last tick for the active side.
    // This is read-only — does NOT mutate whiteMs/blackMs.
    // Only makeMove() and tickClock() mutate the stored values.
    if (this._status === "active" && this.lastTickAt > 0) {
      const elapsed = now - this.lastTickAt;
      const turn = getCurrentTurn(this.chess);
      if (turn === "w") wMs -= elapsed;
      else bMs -= elapsed;
    }

    return {
      whiteMs: Math.max(0, wMs),
      blackMs: Math.max(0, bMs),
      activeColor: this._status === "active" ? getCurrentTurn(this.chess) : null,
      lastSyncAt: now,
    };
  }

  /** Clean up timers. */
  destroy(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
  }

  // --- Private ---

  private clockSyncCounter = 0;

  private startGame(): void {
    this._status = "active";
    this.lastTickAt = Date.now();

    // Check timeout every 1s, broadcast clock sync every 5s
    this.clockInterval = setInterval(() => {
      if (this._status !== "active") return;
      this.checkTimeout();
      this.clockSyncCounter++;
      if (this.clockSyncCounter >= 5) {
        this.clockSyncCounter = 0;
        this.onClockSync?.(this.getClockState());
      }
    }, 1_000);
  }

  private checkTimeout(): void {
    const clock = this.getClockState();
    if (clock.whiteMs <= 0) {
      this.endGame("black_win", "timeout");
    } else if (clock.blackMs <= 0) {
      this.endGame("white_win", "timeout");
    }
  }

  private endGame(result: GameResult, reason: EndReason): void {
    if (this._status === "completed" || this._status === "abandoned") return;

    this._status = reason === "abandoned" ? "abandoned" : "completed";
    this._result = result;
    this._endReason = reason;

    // Clean up clock interval
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }

    // Clean up disconnect grace timers (C2 fix)
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();

    // Clear idempotence cache — game is over, no more moves
    this.lastMoveResult.clear();

    this.onGameOver?.(result, reason);
  }
}
