import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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

// Slow mock that never responds to "go" — simulates timeout
class SlowMockWorker extends MockWorker {
  postMessage(msg: string) {
    if (msg === "uci") {
      setTimeout(() => {
        this.onmessage?.({ data: "uciok" } as MessageEvent);
      }, 0);
    }
    // "go" commands are silently ignored → timeout
  }

  terminate() {}
}

// Error mock that fires onerror on init
class ErrorMockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;

  constructor() {
    // Use queueMicrotask to fire error after onmessage/onerror are assigned
    // but before fake timers need to be advanced
    queueMicrotask(() => {
      this.onerror?.({ message: "WASM crash" } as ErrorEvent);
    });
  }

  postMessage() {}
  terminate() {}
}

describe("StockfishManager", () => {
  let manager: StockfishManager;

  beforeEach(() => {
    vi.useFakeTimers();
    // Mock the Worker constructor
    vi.stubGlobal("Worker", class extends MockWorker {
      constructor() { super(); }
    });
    manager = new StockfishManager();
  });

  afterEach(() => {
    manager.destroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("init", () => {
    it("initializes successfully", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await expect(initPromise).resolves.toBeUndefined();
    });

    it("is idempotent (calling init twice is safe)", async () => {
      const p1 = manager.init();
      await vi.runAllTimersAsync();
      await p1;
      const p2 = manager.init();
      await vi.runAllTimersAsync();
      await expect(p2).resolves.toBeUndefined();
    });
  });

  describe("setLevel", () => {
    it("clamps level to valid range", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;
      // Should not throw for out-of-range values
      expect(() => manager.setLevel(0)).not.toThrow();
      expect(() => manager.setLevel(11)).not.toThrow();
      expect(() => manager.setLevel(5)).not.toThrow();
    });
  });

  describe("getBestMove", () => {
    it("returns a move string", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      const movePromise = manager.getBestMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
      await vi.runAllTimersAsync();
      await expect(movePromise).resolves.toBe("e2e4");
    });

    it("throws if not initialized", async () => {
      await expect(
        manager.getBestMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
      ).rejects.toThrow("not initialized");
    });

    it("times out and enters degraded state", async () => {
      vi.stubGlobal("Worker", class extends SlowMockWorker {
        constructor() { super(); }
      });
      const slowManager = new StockfishManager();
      const initPromise = slowManager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      expect(slowManager.isDegraded).toBe(false);

      const movePromise = slowManager.getBestMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");

      // Catch the rejection immediately to prevent unhandled rejection
      const result = movePromise.catch((err) => err);

      // Advance past the 15s timeout
      await vi.advanceTimersByTimeAsync(16_000);

      const err = await result;
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toContain("timed out");
      expect(slowManager.isDegraded).toBe(true);

      slowManager.destroy();
    });
  });

  describe("isDegraded", () => {
    it("starts as false", () => {
      expect(manager.isDegraded).toBe(false);
    });

    it("becomes true on worker error", async () => {
      vi.stubGlobal("Worker", class extends ErrorMockWorker {
        constructor() { super(); }
      });
      const errorManager = new StockfishManager();
      const initPromise = errorManager.init();

      // ErrorMockWorker fires via queueMicrotask — just await the promise
      await expect(initPromise).rejects.toThrow("WASM crash");
      expect(errorManager.isDegraded).toBe(true);

      errorManager.destroy();
    });
  });

  describe("reinit", () => {
    it("recovers from degraded state", async () => {
      // Force degraded state
      vi.stubGlobal("Worker", class extends ErrorMockWorker {
        constructor() { super(); }
      });
      const m = new StockfishManager();
      const initPromise = m.init();
      await initPromise.catch(() => {});
      expect(m.isDegraded).toBe(true);

      // Now reinit with working Worker
      vi.stubGlobal("Worker", class extends MockWorker {
        constructor() { super(); }
      });
      const reinitPromise = m.reinit();
      await vi.runAllTimersAsync();
      await reinitPromise;

      expect(m.isDegraded).toBe(false);

      m.destroy();
    });
  });

  describe("destroy", () => {
    it("cleans up without errors", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;
      expect(() => manager.destroy()).not.toThrow();
    });

    it("is safe to call multiple times", () => {
      expect(() => manager.destroy()).not.toThrow();
      expect(() => manager.destroy()).not.toThrow();
    });

    it("rejects pending getBestMove promise", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      // Use a worker that never responds to "go"
      vi.stubGlobal("Worker", class extends SlowMockWorker {
        constructor() { super(); }
      });
      const m2 = new StockfishManager();
      const initPromise2 = m2.init();
      await vi.runAllTimersAsync();
      await initPromise2;

      const movePromise = m2.getBestMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");

      // Destroy while getBestMove is pending
      m2.destroy();

      await expect(movePromise).rejects.toThrow("Stockfish destroyed");
    });
  });

  describe("stop", () => {
    it("does not throw when not initialized", () => {
      expect(() => manager.stop()).not.toThrow();
    });

    it("does not throw when initialized", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;
      expect(() => manager.stop()).not.toThrow();
    });
  });
});
