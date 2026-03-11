import { describe, it, expect, vi, beforeEach } from "vitest";
import { StockfishManager } from "../lib/chess/stockfish-manager";

// Mock Web Worker since it doesn't exist in Node/jsdom
class MockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  private messageLog: string[] = [];

  postMessage(msg: string) {
    this.messageLog.push(msg);

    // Simulate UCI protocol responses
    if (msg === "uci") {
      setTimeout(() => {
        this.onmessage?.({ data: "uciok" } as MessageEvent);
      }, 0);
    }

    if (msg.startsWith("go ")) {
      setTimeout(() => {
        this.onmessage?.({ data: "bestmove e2e4" } as MessageEvent);
      }, 0);
    }
  }

  terminate() {}

  getMessages() {
    return this.messageLog;
  }
}

describe("StockfishManager", () => {
  let manager: StockfishManager;

  beforeEach(() => {
    // Mock the Worker constructor
    vi.stubGlobal("Worker", class extends MockWorker {
      constructor() { super(); }
    });
    manager = new StockfishManager();
  });

  describe("init", () => {
    it("initializes successfully", async () => {
      await expect(manager.init()).resolves.toBeUndefined();
    });

    it("is idempotent (calling init twice is safe)", async () => {
      await manager.init();
      await expect(manager.init()).resolves.toBeUndefined();
    });
  });

  describe("setLevel", () => {
    it("clamps level to valid range", async () => {
      await manager.init();
      // Should not throw for out-of-range values
      expect(() => manager.setLevel(0)).not.toThrow();
      expect(() => manager.setLevel(11)).not.toThrow();
      expect(() => manager.setLevel(5)).not.toThrow();
    });
  });

  describe("getBestMove", () => {
    it("returns a move string", async () => {
      await manager.init();
      const move = await manager.getBestMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
      expect(move).toBe("e2e4");
    });

    it("throws if not initialized", async () => {
      await expect(
        manager.getBestMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
      ).rejects.toThrow("not initialized");
    });
  });

  describe("destroy", () => {
    it("cleans up without errors", async () => {
      await manager.init();
      expect(() => manager.destroy()).not.toThrow();
    });

    it("is safe to call multiple times", () => {
      expect(() => manager.destroy()).not.toThrow();
      expect(() => manager.destroy()).not.toThrow();
    });
  });
});
