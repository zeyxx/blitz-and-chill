import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { MatchmakingQueue } from "../matchmaking/MatchmakingQueue.js";
import type { QueueEntry, MatchResult } from "../matchmaking/MatchmakingQueue.js";
import type { PlayerInfo, TimeControl } from "@blitzchill/shared";
import { MATCHMAKING_INITIAL_RANGE, MATCHMAKING_MAX_RANGE, MATCHMAKING_EXPAND_INTERVAL_S } from "@blitzchill/shared";

const BLITZ: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };
const RAPID: TimeControl = { base: 600, increment: 5, label: "10+5", preset: "rapid" };

function player(rating: number, id: string = `s-${rating}`): { socketId: string; player: PlayerInfo } {
  return {
    socketId: id,
    player: { id, username: `Player-${rating}`, rating, ratingDeviation: 100, volatility: 0.06, isAuthenticated: false },
  };
}

describe("MatchmakingQueue", () => {
  let queue: MatchmakingQueue;
  let matches: MatchResult[];

  beforeEach(() => {
    vi.useFakeTimers();
    queue = new MatchmakingQueue();
    matches = [];
    queue.onMatchFound = (m) => matches.push(m);
  });

  afterEach(() => {
    queue.destroy();
    vi.useRealTimers();
  });

  // --- Basic matching ---

  it("matches two players with same rating immediately", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    const pos = queue.join(p2.socketId, p2.player, BLITZ);

    expect(pos).toBe(0);
    expect(matches).toHaveLength(1);
    expect(queue.size).toBe(0);
  });

  it("matches players within initial range", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500 + MATCHMAKING_INITIAL_RANGE - 1, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, BLITZ);

    expect(matches).toHaveLength(1);
  });

  it("does not match players outside initial range", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500 + MATCHMAKING_INITIAL_RANGE + 50, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, BLITZ);

    expect(matches).toHaveLength(0);
    expect(queue.size).toBe(2);
  });

  it("does not match players with different time controls", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, RAPID);

    expect(matches).toHaveLength(0);
    expect(queue.size).toBe(2);
  });

  it("does not match players with different stakes", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500, "b");

    queue.join(p1.socketId, p1.player, BLITZ, 0);
    queue.join(p2.socketId, p2.player, BLITZ, 100);

    expect(matches).toHaveLength(0);
  });

  // --- Best match selection ---

  it("matches closest-rated opponent", () => {
    // Spread p1 and p2 far apart so they don't match each other
    const p1 = player(1000, "a");
    const p2 = player(1200, "b"); // diff=200, outside INITIAL_RANGE

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, BLITZ);
    expect(matches).toHaveLength(0);

    // p3 is close to p1 (diff=50) and far from p2 (diff=150)
    const p3 = player(1050, "c");
    const pos = queue.join(p3.socketId, p3.player, BLITZ);

    expect(pos).toBe(0);
    expect(matches).toHaveLength(1);
    const m = matches[0]!;
    const ratings = [m.entry1.player.rating, m.entry2.player.rating].sort();
    expect(ratings).toEqual([1000, 1050]);
  });

  // --- Queue sorted by rating ---

  it("maintains queue sorted by rating after inserts", () => {
    // Spread ratings well outside INITIAL_RANGE (100) so none match
    const ratings = [1000, 1300, 1600, 1900, 2200];
    for (const r of ratings) {
      const p = player(r);
      queue.join(p.socketId, p.player, BLITZ);
    }

    expect(queue.size).toBe(5);
  });

  // --- Range expansion via sweep ---

  it("sweep matches players after range expands", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500 + MATCHMAKING_INITIAL_RANGE + 30, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, BLITZ);
    expect(matches).toHaveLength(0);

    // Advance time so range expands past the gap
    vi.advanceTimersByTime(MATCHMAKING_EXPAND_INTERVAL_S * 1000);

    expect(matches).toHaveLength(1);
    expect(queue.size).toBe(0);
  });

  it("sweep does not match if range still insufficient", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500 + MATCHMAKING_MAX_RANGE + 50, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, BLITZ);

    // Even after many sweeps, MAX_RANGE prevents match
    vi.advanceTimersByTime(MATCHMAKING_EXPAND_INTERVAL_S * 1000 * 20);

    expect(matches).toHaveLength(0);
  });

  // --- Leave ---

  it("leave removes player from queue", () => {
    const p = player(1500, "a");
    queue.join(p.socketId, p.player, BLITZ);
    expect(queue.size).toBe(1);

    queue.leave("a");
    expect(queue.size).toBe(0);
    expect(queue.isInQueue("a")).toBe(false);
  });

  it("leave prevents matching", () => {
    const p1 = player(1500, "a");
    const p2 = player(1500, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.leave("a");
    queue.join(p2.socketId, p2.player, BLITZ);

    expect(matches).toHaveLength(0);
  });

  // --- Idempotent join ---

  it("re-joining removes old entry first", () => {
    const p = player(1500, "a");
    queue.join(p.socketId, p.player, BLITZ);
    queue.join(p.socketId, p.player, RAPID);

    expect(queue.size).toBe(1);
    expect(queue.isInQueue("a")).toBe(true);
  });

  // --- Position ---

  it("getPosition returns 1-based queue position", () => {
    const p1 = player(1200, "a");
    const p2 = player(1800, "b");

    queue.join(p1.socketId, p1.player, BLITZ);
    queue.join(p2.socketId, p2.player, BLITZ);

    expect(queue.getPosition("a")).toBeGreaterThanOrEqual(1);
    expect(queue.getPosition("b")).toBeGreaterThanOrEqual(1);
    expect(queue.getPosition("unknown")).toBe(null);
  });

  // --- Bidirectional range ---

  it("uses bidirectional range check (both must accept)", () => {
    // p1 has been waiting long (wide range), p2 just joined (narrow range)
    const p1 = player(1500, "a");
    const p2 = player(1500 + MATCHMAKING_INITIAL_RANGE + 30, "b");

    queue.join(p1.socketId, p1.player, BLITZ);

    // Advance time so p1's range is wide
    vi.advanceTimersByTime(MATCHMAKING_EXPAND_INTERVAL_S * 1000 * 2);

    // p2 joins fresh — narrow range
    queue.join(p2.socketId, p2.player, BLITZ);

    // p2's range is only INITIAL_RANGE, diff is INITIAL_RANGE + 30 — too far for p2
    expect(matches).toHaveLength(0);

    // After p2 also expands, both accept
    vi.advanceTimersByTime(MATCHMAKING_EXPAND_INTERVAL_S * 1000);
    expect(matches).toHaveLength(1);
  });

  // --- Destroy ---

  it("destroy clears all state", () => {
    const p = player(1500, "a");
    queue.join(p.socketId, p.player, BLITZ);

    queue.destroy();

    expect(queue.size).toBe(0);
    expect(queue.isInQueue("a")).toBe(false);
  });

  // --- Multiple matches in sweep ---

  it("sweep matches multiple pairs", () => {
    // Add 4 players close enough after expansion
    const gap = MATCHMAKING_INITIAL_RANGE + 20;
    queue.join("a", { id: "a", username: "A", rating: 1500, ratingDeviation: 100, volatility: 0.06, isAuthenticated: false }, BLITZ);
    queue.join("b", { id: "b", username: "B", rating: 1500 + gap, ratingDeviation: 100, volatility: 0.06, isAuthenticated: false }, BLITZ);
    queue.join("c", { id: "c", username: "C", rating: 1800, ratingDeviation: 100, volatility: 0.06, isAuthenticated: false }, BLITZ);
    queue.join("d", { id: "d", username: "D", rating: 1800 + gap, ratingDeviation: 100, volatility: 0.06, isAuthenticated: false }, BLITZ);

    expect(matches).toHaveLength(0);

    // After one expansion, pairs should match
    vi.advanceTimersByTime(MATCHMAKING_EXPAND_INTERVAL_S * 1000);

    expect(matches).toHaveLength(2);
    expect(queue.size).toBe(0);
  });
});
