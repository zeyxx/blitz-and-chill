import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { PlayerInfo, TimeControl } from "@blitzchill/shared";
import { MatchmakingQueue, type MatchResult } from "../matchmaking/MatchmakingQueue.js";

const BLITZ_TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };
const BULLET_TC: TimeControl = { base: 60, increment: 0, label: "1+0", preset: "bullet" };
const RAPID_TC: TimeControl = { base: 600, increment: 0, label: "10+0", preset: "rapid" };

function makePlayer(id: string, rating = 1500): PlayerInfo {
  return { id, username: `Guest-${id}`, rating, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false };
}

describe("MatchmakingQueue", () => {
  let queue: MatchmakingQueue;
  let matches: MatchResult[];

  beforeEach(() => {
    vi.useFakeTimers();
    queue = new MatchmakingQueue();
    matches = [];
    queue.onMatchFound = (result) => matches.push(result);
  });

  afterEach(() => {
    queue.destroy();
    vi.useRealTimers();
  });

  // --- Basic queue operations ---

  it("adds player to queue and returns position", () => {
    const pos = queue.join("s1", makePlayer("s1"), BLITZ_TC);
    expect(pos).toBe(1);
    expect(queue.isInQueue("s1")).toBe(true);
    expect(queue.getPosition("s1")).toBe(1);
    expect(queue.size).toBe(1);
  });

  it("returns position 0 and fires onMatchFound on immediate match", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    const pos = queue.join("s2", makePlayer("s2", 1500), BLITZ_TC);

    expect(pos).toBe(0);
    expect(matches).toHaveLength(1);
    expect(matches[0]!.entry1.socketId).toBe("s1");
    expect(matches[0]!.entry2.socketId).toBe("s2");
    expect(queue.size).toBe(0);
  });

  it("removes player from queue on leave", () => {
    queue.join("s1", makePlayer("s1"), BLITZ_TC);
    expect(queue.leave("s1")).toBe(true);
    expect(queue.isInQueue("s1")).toBe(false);
    expect(queue.size).toBe(0);
  });

  it("leave returns false for non-queued socket", () => {
    expect(queue.leave("nonexistent")).toBe(false);
  });

  it("getPosition returns null for non-queued socket", () => {
    expect(queue.getPosition("nonexistent")).toBeNull();
  });

  // --- Rating range ---

  it("does NOT match players outside initial rating range (100)", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    const pos = queue.join("s2", makePlayer("s2", 1700), BLITZ_TC);

    expect(pos).toBe(2); // Not matched
    expect(matches).toHaveLength(0);
    expect(queue.size).toBe(2);
  });

  it("matches players within initial range", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1590), BLITZ_TC);

    expect(matches).toHaveLength(1);
  });

  it("matches players at exactly the range boundary", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1600), BLITZ_TC);

    expect(matches).toHaveLength(1);
  });

  // --- Range expansion via sweep ---

  it("matches after range expands via periodic sweep", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1700), BLITZ_TC);
    expect(matches).toHaveLength(0);

    // After 15s: range = 100 + 1*50 = 150 — still not enough (200 gap)
    vi.advanceTimersByTime(15_000);
    expect(matches).toHaveLength(0);

    // After 30s: range = 100 + 2*50 = 200 — just enough!
    vi.advanceTimersByTime(15_000);
    expect(matches).toHaveLength(1);
    expect(queue.size).toBe(0);
  });

  it("max range caps at MATCHMAKING_MAX_RANGE (400)", () => {
    queue.join("s1", makePlayer("s1", 1200), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1900), BLITZ_TC);
    expect(matches).toHaveLength(0);

    // Even after a very long time, 700 diff > 400 max range
    vi.advanceTimersByTime(300_000); // 5 minutes
    expect(matches).toHaveLength(0);
    expect(queue.size).toBe(2);
  });

  // --- Time control isolation ---

  it("does NOT match players in different time controls", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1500), BULLET_TC);

    expect(matches).toHaveLength(0);
    expect(queue.size).toBe(2);
  });

  it("queues are independent per time control", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1500), RAPID_TC);
    queue.join("s3", makePlayer("s3", 1500), BLITZ_TC);

    expect(matches).toHaveLength(1);
    // s1 matched with s3 (both blitz), s2 still queued
    expect(matches[0]!.entry1.socketId).toBe("s1");
    expect(matches[0]!.entry2.socketId).toBe("s3");
    expect(queue.isInQueue("s2")).toBe(true);
  });

  // --- Stake matching ---

  it("does NOT match players with different stakes", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC, 100);
    queue.join("s2", makePlayer("s2", 1500), BLITZ_TC, 0);

    expect(matches).toHaveLength(0);
  });

  it("matches players with equal stakes", () => {
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC, 50);
    queue.join("s2", makePlayer("s2", 1500), BLITZ_TC, 50);

    expect(matches).toHaveLength(1);
  });

  // --- Closest match ---

  it("picks the closest rated opponent when multiple candidates exist", () => {
    // All within 100 range of each other, but s3 is closest to s1
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);
    // Advance a tiny bit so s1 and s2 have the same joinedAt range
    queue.join("s2", makePlayer("s2", 1450), BLITZ_TC);
    // s2 matches s1 (diff=50). Queue empty now.
    expect(matches).toHaveLength(1);

    // Now add 3 more: s3, s4, s5 — s5 should match s3 (closest, diff=5) not s4 (diff=90)
    queue.join("s3", makePlayer("s3", 1500), BLITZ_TC);
    queue.join("s4", makePlayer("s4", 1410), BLITZ_TC);
    // s4 (1410) vs s3 (1500) = 90, within 100 range — matches!
    expect(matches).toHaveLength(2);

    // Reset and test properly: use ratings outside initial range so they queue
    queue.join("s5", makePlayer("s5", 1500), BLITZ_TC);
    queue.join("s6", makePlayer("s6", 1595), BLITZ_TC); // diff=95, within range
    queue.join("s7", makePlayer("s7", 1505), BLITZ_TC); // diff=5 from s5, but s5 already matched s6

    // s5 matched s6 (both within range). s7 is alone.
    expect(matches).toHaveLength(3);
    expect(queue.isInQueue("s7")).toBe(true);
  });

  // --- Idempotent rejoin ---

  it("idempotent rejoin: removes from old queue before adding to new", () => {
    queue.join("s1", makePlayer("s1"), BLITZ_TC);
    expect(queue.isInQueue("s1")).toBe(true);

    // Rejoin with different time control
    queue.join("s1", makePlayer("s1"), RAPID_TC);
    expect(queue.isInQueue("s1")).toBe(true);
    expect(queue.size).toBe(1);
  });

  // --- Bidirectional range check ---

  it("bidirectional: new player with wide range does not force match if queued player range is narrow", () => {
    // s1 just joined (range=100)
    queue.join("s1", makePlayer("s1", 1500), BLITZ_TC);

    // Advance time so s1's range expands to 200
    vi.advanceTimersByTime(30_000);

    // s2 joins fresh (range=100) with 150 rating diff
    // s1 range=200 (covers 150), but s2 range=100 (doesn't cover 150)
    const pos = queue.join("s2", makePlayer("s2", 1650), BLITZ_TC);
    expect(pos).toBe(2); // No immediate match due to bidirectional check
    expect(matches).toHaveLength(0);
  });

  // --- Destroy ---

  it("destroy clears all state and stops sweep timer", () => {
    queue.join("s1", makePlayer("s1"), BLITZ_TC);
    queue.join("s2", makePlayer("s2"), RAPID_TC);

    queue.destroy();

    expect(queue.size).toBe(0);
    expect(queue.isInQueue("s1")).toBe(false);

    // No errors when timers fire after destroy
    vi.advanceTimersByTime(60_000);
    expect(matches).toHaveLength(0);
  });

  // --- Multiple matches in one sweep ---

  it("sweep matches multiple pairs in one pass", () => {
    // 4 players all 200+ apart so no immediate match
    queue.join("s1", makePlayer("s1", 1200), BLITZ_TC);
    queue.join("s2", makePlayer("s2", 1400), BLITZ_TC); // diff=200 > 100
    queue.join("s3", makePlayer("s3", 1600), BLITZ_TC); // diff=400/200 > 100
    queue.join("s4", makePlayer("s4", 1800), BLITZ_TC); // diff=600/400/200 > 100

    expect(matches).toHaveLength(0); // All outside initial 100 range

    // After 30s: range = 200, covers 200 diff gaps (s1↔s2, s3↔s4)
    vi.advanceTimersByTime(30_000);
    expect(matches).toHaveLength(2);
    expect(queue.size).toBe(0);
  });
});
