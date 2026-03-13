import type { PlayerInfo, TimeControl } from "@blitzchill/shared";
import {
  MATCHMAKING_INITIAL_RANGE,
  MATCHMAKING_RANGE_STEP,
  MATCHMAKING_EXPAND_INTERVAL_S,
  MATCHMAKING_MAX_RANGE,
} from "@blitzchill/shared";

export interface QueueEntry {
  socketId: string;
  player: PlayerInfo;
  timeControl: TimeControl;
  stake: number;
  joinedAt: number;
}

export interface MatchResult {
  entry1: QueueEntry;
  entry2: QueueEntry;
}

/** Queue key = exact time control (base + increment). */
function queueKey(tc: TimeControl): string {
  return `${tc.base}_${tc.increment}`;
}

/** Calculate current search range based on time in queue. */
function currentRange(entry: QueueEntry, now: number): number {
  const elapsed = (now - entry.joinedAt) / 1000;
  const intervals = Math.floor(elapsed / MATCHMAKING_EXPAND_INTERVAL_S);
  return Math.min(
    MATCHMAKING_INITIAL_RANGE + intervals * MATCHMAKING_RANGE_STEP,
    MATCHMAKING_MAX_RANGE
  );
}

/** Binary search: find insertion index to keep array sorted by rating (ascending). */
function binaryInsertIndex(queue: QueueEntry[], rating: number): number {
  let lo = 0, hi = queue.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (queue[mid]!.player.rating < rating) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export class MatchmakingQueue {
  /** queueKey -> entries waiting for a match */
  private queues = new Map<string, QueueEntry[]>();

  /** socketId -> queueKey (for fast removal) */
  private socketToKey = new Map<string, string>();

  /** Periodic sweep timer for range expansion */
  private sweepTimer: ReturnType<typeof setInterval> | null = null;

  /** Called when two players are matched. */
  onMatchFound?: (result: MatchResult) => void;

  constructor() {
    // Sweep every EXPAND_INTERVAL to re-check expanded ranges
    this.sweepTimer = setInterval(
      () => this.sweep(),
      MATCHMAKING_EXPAND_INTERVAL_S * 1000
    );
  }

  /**
   * Add a player to the matchmaking queue.
   * Returns the queue position (1-based), or 0 if immediately matched.
   */
  join(
    socketId: string,
    player: PlayerInfo,
    timeControl: TimeControl,
    stake: number = 0
  ): number {
    // Idempotent: remove if already queued
    if (this.socketToKey.has(socketId)) {
      this.leave(socketId);
    }

    const key = queueKey(timeControl);
    const now = Date.now();

    const entry: QueueEntry = {
      socketId,
      player,
      timeControl,
      stake,
      joinedAt: now,
    };

    // Try to find an immediate match
    const match = this.tryMatch(key, entry, now);
    if (match) {
      this.onMatchFound?.({ entry1: match, entry2: entry });
      return 0;
    }

    // No match — binary insert to keep queue sorted by rating
    let queue = this.queues.get(key);
    if (!queue) {
      queue = [];
      this.queues.set(key, queue);
    }
    const insertIdx = binaryInsertIndex(queue, entry.player.rating);
    queue.splice(insertIdx, 0, entry);
    this.socketToKey.set(socketId, key);

    return queue.length;
  }

  /** Remove a player from the queue. Returns true if they were queued. */
  leave(socketId: string): boolean {
    const key = this.socketToKey.get(socketId);
    if (!key) return false;

    const queue = this.queues.get(key);
    if (queue) {
      const idx = queue.findIndex((e) => e.socketId === socketId);
      if (idx !== -1) queue.splice(idx, 1);
      if (queue.length === 0) this.queues.delete(key);
    }

    this.socketToKey.delete(socketId);
    return true;
  }

  /** Check if a socket is currently in the queue. */
  isInQueue(socketId: string): boolean {
    return this.socketToKey.has(socketId);
  }

  /** Get the queue position (1-based) for a socket, or null if not queued. */
  getPosition(socketId: string): number | null {
    const key = this.socketToKey.get(socketId);
    if (!key) return null;
    const queue = this.queues.get(key);
    if (!queue) return null;
    const idx = queue.findIndex((e) => e.socketId === socketId);
    return idx === -1 ? null : idx + 1;
  }

  /** Total number of players across all queues. */
  get size(): number {
    return this.socketToKey.size;
  }

  /** Clear all queues and stop the sweep timer. */
  destroy(): void {
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
    this.queues.clear();
    this.socketToKey.clear();
  }

  /**
   * Try to find a matching opponent in the given queue.
   * Queue is sorted by rating — binary search to insertion point,
   * then scan outward. O(k) where k = entries within MAX_RANGE.
   */
  private tryMatch(
    key: string,
    newEntry: QueueEntry,
    now: number
  ): QueueEntry | null {
    const queue = this.queues.get(key);
    if (!queue || queue.length === 0) return null;

    const newRange = currentRange(newEntry, now);
    const rating = newEntry.player.rating;
    const insertIdx = binaryInsertIndex(queue, rating);

    let bestIdx = -1;
    let bestDiff = Infinity;

    // Scan left (lower ratings)
    for (let i = insertIdx - 1; i >= 0; i--) {
      const candidate = queue[i]!;
      const diff = rating - candidate.player.rating;
      if (diff > MATCHMAKING_MAX_RANGE) break;

      if (candidate.stake !== newEntry.stake) continue;
      const candidateRange = currentRange(candidate, now);
      if (diff <= newRange && diff <= candidateRange && diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }

    // Scan right (higher or equal ratings)
    for (let i = insertIdx; i < queue.length; i++) {
      const candidate = queue[i]!;
      const diff = candidate.player.rating - rating;
      if (diff > MATCHMAKING_MAX_RANGE) break;

      if (candidate.stake !== newEntry.stake) continue;
      const candidateRange = currentRange(candidate, now);
      if (diff <= newRange && diff <= candidateRange && diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) return null;

    const matched = queue.splice(bestIdx, 1)[0]!;
    if (queue.length === 0) this.queues.delete(key);
    this.socketToKey.delete(matched.socketId);

    return matched;
  }

  /**
   * Periodic sweep: re-check all queues for matches
   * that became possible due to expanded ranges.
   * Queue is sorted by rating — early break when diff > MAX_RANGE.
   */
  private sweep(): void {
    const now = Date.now();

    for (const [key, queue] of this.queues.entries()) {
      if (queue.length < 2) continue;

      let i = 0;
      while (i < queue.length - 1) {
        const entry = queue[i]!;
        const entryRange = currentRange(entry, now);
        let matched = false;

        for (let j = i + 1; j < queue.length; j++) {
          const candidate = queue[j]!;
          const diff = candidate.player.rating - entry.player.rating;
          // Sorted ascending: if diff > MAX_RANGE, all further are farther
          if (diff > MATCHMAKING_MAX_RANGE) break;

          const candidateRange = currentRange(candidate, now);

          if (
            diff <= entryRange &&
            diff <= candidateRange &&
            candidate.stake === entry.stake
          ) {
            queue.splice(j, 1);
            queue.splice(i, 1);
            this.socketToKey.delete(entry.socketId);
            this.socketToKey.delete(candidate.socketId);

            if (queue.length === 0) this.queues.delete(key);

            this.onMatchFound?.({ entry1: entry, entry2: candidate });
            matched = true;
            break;
          }
        }

        if (!matched) i++;
      }
    }
  }
}
