import type { ClockState, PieceColor } from "@blitzchill/shared";

/**
 * Manages the game clock for a two-player chess game.
 * Handles time deduction, increment, periodic sync, and timeout detection.
 * Single responsibility: clock state only.
 */
export class ClockManager {
  onTimeout: ((loser: PieceColor) => void) | undefined;
  onSync: ((state: ClockState) => void) | undefined;

  private whiteMs: number;
  private blackMs: number;
  private lastTickAt = 0;
  private clockInterval: ReturnType<typeof setInterval> | null = null;
  private syncCounter = 0;
  private activeColor: PieceColor | null = null;

  constructor(
    private readonly baseMs: number,
    private readonly incrementMs: number,
  ) {
    this.whiteMs = baseMs;
    this.blackMs = baseMs;
  }

  /** Start the clock. Called when both players have joined. */
  start(): void {
    this.activeColor = "w"; // White moves first
    this.lastTickAt = Date.now();

    this.clockInterval = setInterval(() => {
      this.checkTimeout();
      this.syncCounter++;
      if (this.syncCounter >= 5) {
        this.syncCounter = 0;
        this.onSync?.(this.getState());
      }
    }, 1_000);
  }

  /** Stop the clock. Called when the game ends. */
  stop(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
    this.activeColor = null;
  }

  /**
   * Record a move: deduct elapsed from the mover, add increment, advance turn.
   * @returns The elapsed time in ms for the move record.
   */
  recordMove(color: PieceColor): number {
    const now = Date.now();
    const elapsed = now - this.lastTickAt;

    if (color === "w") {
      this.whiteMs -= elapsed;
      this.whiteMs += this.incrementMs;
    } else {
      this.blackMs -= elapsed;
      this.blackMs += this.incrementMs;
    }

    this.lastTickAt = now;
    this.activeColor = color === "w" ? "b" : "w";
    return elapsed;
  }

  /**
   * Live read-only snapshot of the clock.
   * Deducts elapsed for the active side without mutating stored values.
   */
  getState(): ClockState {
    const now = Date.now();
    let wMs = this.whiteMs;
    let bMs = this.blackMs;

    if (this.activeColor !== null && this.lastTickAt > 0) {
      const elapsed = now - this.lastTickAt;
      if (this.activeColor === "w") wMs -= elapsed;
      else bMs -= elapsed;
    }

    return {
      whiteMs: Math.max(0, wMs),
      blackMs: Math.max(0, bMs),
      activeColor: this.activeColor,
      lastSyncAt: now,
    };
  }

  // --- Private ---

  private checkTimeout(): void {
    const state = this.getState();
    if (state.whiteMs <= 0) {
      this.stop();
      this.onTimeout?.("w");
    } else if (state.blackMs <= 0) {
      this.stop();
      this.onTimeout?.("b");
    }
  }
}
