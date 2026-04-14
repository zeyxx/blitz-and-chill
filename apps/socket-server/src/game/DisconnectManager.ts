import type { PieceColor } from "@blitzchill/shared";
import { DISCONNECT_GRACE_MS, MAX_TOTAL_GRACE_MS } from "../constants.js";

/**
 * Manages disconnect grace periods for players in a chess game.
 * Single responsibility: track disconnect timers and accumulated grace time.
 */
export class DisconnectManager {
  /** Fired when a player's grace period expires without reconnecting. */
  onExpired: ((socketId: string, color: PieceColor) => void) | undefined;

  private disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private totalGraceUsed = new Map<string, number>(); // socketId → ms used
  private disconnectStarted = new Map<string, number>(); // socketId → timestamp

  /**
   * Start a grace period for a disconnected player.
   * If total grace is exhausted, fires onExpired immediately (returns 0).
   * @returns Remaining grace ms, or 0 if already exhausted.
   */
  handleDisconnect(socketId: string, color: PieceColor): number {
    const used = this.totalGraceUsed.get(socketId) ?? 0;
    if (used >= MAX_TOTAL_GRACE_MS) {
      // No grace left — expire immediately (caller handles game end)
      this.onExpired?.(socketId, color);
      return 0;
    }

    const remaining = Math.min(DISCONNECT_GRACE_MS, MAX_TOTAL_GRACE_MS - used);
    this.disconnectStarted.set(socketId, Date.now());

    const timer = setTimeout(() => {
      this.disconnectTimers.delete(socketId);
      this.disconnectStarted.delete(socketId);
      this.onExpired?.(socketId, color);
    }, remaining);

    this.disconnectTimers.set(socketId, timer);
    return remaining;
  }

  /**
   * Cancel the grace period for a reconnecting player.
   * Accumulates the grace time used and migrates tracking to the new socketId.
   */
  handleReconnect(socketId: string, newSocketId: string): void {
    // Accumulate grace time used this cycle
    const startedAt = this.disconnectStarted.get(socketId);
    if (startedAt) {
      const elapsed = Date.now() - startedAt;
      const prev = this.totalGraceUsed.get(socketId) ?? 0;
      this.totalGraceUsed.set(socketId, prev + elapsed);
      this.disconnectStarted.delete(socketId);
    }

    // Cancel the expiry timer
    const timer = this.disconnectTimers.get(socketId);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(socketId);
    }

    // Migrate to new socketId
    const graceUsed = this.totalGraceUsed.get(socketId);
    if (graceUsed !== undefined) {
      this.totalGraceUsed.delete(socketId);
      this.totalGraceUsed.set(newSocketId, graceUsed);
    }
  }

  /** Clear all active timers. Call on game end or destroy. */
  destroy(): void {
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
    this.disconnectStarted.clear();
  }
}
