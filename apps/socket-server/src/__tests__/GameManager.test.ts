import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { GameManager } from "../game/GameManager.js";
import type { GameConfig, TimeControl } from "@blitzchill/shared";

const blitz5: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

function makeConfig(): GameConfig {
  return { mode: "online", timeControl: blitz5, stake: 0 };
}

describe("GameManager", () => {
  let manager: GameManager;

  beforeEach(() => {
    manager = new GameManager();
  });

  afterEach(() => {
    manager.destroy();
  });

  describe("createGame", () => {
    it("creates a game with a unique ID", () => {
      const room = manager.createGame(makeConfig());
      expect(room.id).toBeDefined();
      expect(room.id.length).toBe(8);
    });

    it("creates games with different IDs", () => {
      const r1 = manager.createGame(makeConfig());
      const r2 = manager.createGame(makeConfig());
      expect(r1.id).not.toBe(r2.id);
    });
  });

  describe("getGame", () => {
    it("retrieves an existing game", () => {
      const room = manager.createGame(makeConfig());
      const found = manager.getGame(room.id);
      expect(found).toBe(room);
    });

    it("returns undefined for non-existent game", () => {
      expect(manager.getGame("nope")).toBeUndefined();
    });
  });

  describe("socket association", () => {
    it("associates a socket with a game", () => {
      const room = manager.createGame(makeConfig());
      manager.associateSocket("socket-1", room.id);
      expect(manager.getGameForSocket("socket-1")).toBe(room);
    });

    it("returns undefined for unassociated socket", () => {
      expect(manager.getGameForSocket("random")).toBeUndefined();
    });

    it("dissociates a socket", () => {
      const room = manager.createGame(makeConfig());
      manager.associateSocket("socket-1", room.id);
      manager.dissociateSocket("socket-1");
      expect(manager.getGameForSocket("socket-1")).toBeUndefined();
    });
  });

  describe("removeGame", () => {
    it("removes a game", () => {
      const room = manager.createGame(makeConfig());
      manager.removeGame(room.id);
      expect(manager.getGame(room.id)).toBeUndefined();
    });

    it("cleans up socket associations on remove", () => {
      const room = manager.createGame(makeConfig());
      manager.associateSocket("socket-1", room.id);
      manager.associateSocket("socket-2", room.id);

      manager.removeGame(room.id);

      // Socket associations should be cleaned up
      expect(manager.getGameForSocket("socket-1")).toBeUndefined();
      expect(manager.getGameForSocket("socket-2")).toBeUndefined();
    });

    it("does not affect sockets from other games", () => {
      const room1 = manager.createGame(makeConfig());
      const room2 = manager.createGame(makeConfig());
      manager.associateSocket("socket-1", room1.id);
      manager.associateSocket("socket-2", room2.id);

      manager.removeGame(room1.id);

      expect(manager.getGameForSocket("socket-1")).toBeUndefined();
      expect(manager.getGameForSocket("socket-2")).toBe(room2);
    });
  });

  describe("stats", () => {
    it("tracks game counts", () => {
      expect(manager.stats.total).toBe(0);

      const r1 = manager.createGame(makeConfig());
      expect(manager.stats.total).toBe(1);
      expect(manager.stats.waiting).toBe(1);

      // Start a game
      r1.addPlayer("s1", { id: "p1", username: "A", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false });
      r1.addPlayer("s2", { id: "p2", username: "B", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false });
      expect(manager.stats.active).toBe(1);
      expect(manager.stats.waiting).toBe(0);
    });
  });

  describe("destroy", () => {
    it("clears all rooms and associations", () => {
      const room = manager.createGame(makeConfig());
      manager.associateSocket("socket-1", room.id);

      manager.destroy();

      expect(manager.getGame(room.id)).toBeUndefined();
      expect(manager.getGameForSocket("socket-1")).toBeUndefined();
      expect(manager.stats.total).toBe(0);
    });
  });

  describe("cleanup timing", () => {
    it("does not immediately purge a finished game with no moves", () => {
      vi.useFakeTimers();
      const manager = new GameManager();
      const room = manager.createGame(makeConfig());

      room.addPlayer("s1", { id: "p1", username: "A", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false });
      room.addPlayer("s2", { id: "p2", username: "B", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false });
      room.resign("s1");

      vi.advanceTimersByTime(60_000);
      expect(manager.getGame(room.id)).toBeDefined();

      manager.destroy();
      vi.useRealTimers();
    });
  });
});
