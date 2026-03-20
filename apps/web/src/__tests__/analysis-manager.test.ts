import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AnalysisManager } from "../lib/chess/analysis-manager";
import type { AnalysisConfig } from "@blitzchill/shared";

const TEST_CONFIG: AnalysisConfig = {
  depth: 18,
  multiPV: 3,
  label: "Test",
  preset: "quick",
};

/** Mock Worker that never responds at all — simulates total worker failure */
class DeadMockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;

  postMessage(_msg: string) {
    // Intentionally does nothing — worker is completely unresponsive
  }

  terminate() {}
}

/** Mock Worker that never responds to "go" — simulates a hang */
class HangingMockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;

  postMessage(msg: string) {
    if (msg === "uci") {
      setTimeout(() => {
        this.onmessage?.({ data: "uciok" } as MessageEvent);
      }, 0);
    }
    // "go" commands are silently ignored — worker hangs
  }

  terminate() {}
}

/** Mock Worker that simulates UCI info lines + bestmove */
class AnalysisMockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  private messageLog: string[] = [];

  postMessage(msg: string) {
    this.messageLog.push(msg);

    if (msg === "uci") {
      setTimeout(() => {
        this.onmessage?.({ data: "uciok" } as MessageEvent);
      }, 0);
    }

    if (msg.startsWith("go ")) {
      setTimeout(() => {
        // Emit info lines for 3 PVs
        this.onmessage?.({
          data: "info depth 18 multipv 1 score cp 35 pv e2e4 e7e5 g1f3",
        } as MessageEvent);
        this.onmessage?.({
          data: "info depth 18 multipv 2 score cp 20 pv d2d4 d7d5",
        } as MessageEvent);
        this.onmessage?.({
          data: "info depth 18 multipv 3 score cp 10 pv g1f3 d7d5",
        } as MessageEvent);
        this.onmessage?.({
          data: "bestmove e2e4 ponder e7e5",
        } as MessageEvent);
      }, 0);
    }
  }

  terminate() {}

  getMessages() {
    return this.messageLog;
  }
}

describe("AnalysisManager", () => {
  let manager: AnalysisManager;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "Worker",
      class extends AnalysisMockWorker {
        constructor() {
          super();
        }
      }
    );
    manager = new AnalysisManager();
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

    it("is idempotent", async () => {
      const p1 = manager.init();
      await vi.runAllTimersAsync();
      await p1;
      const p2 = manager.init();
      await vi.runAllTimersAsync();
      await expect(p2).resolves.toBeUndefined();
    });

    it("rejects after 10s if worker never responds", async () => {
      vi.stubGlobal(
        "Worker",
        class extends DeadMockWorker {
          constructor() {
            super();
          }
        }
      );
      const deadManager = new AnalysisManager();

      const initPromise = deadManager.init();
      const expectation = expect(initPromise).rejects.toThrow("timed out");

      await vi.advanceTimersByTimeAsync(10_000);

      await expectation;
    });
  });

  describe("analyzePosition", () => {
    it("returns PV lines for a position", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      const linesPromise = manager.analyzePosition(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        TEST_CONFIG
      );
      await vi.runAllTimersAsync();
      const lines = await linesPromise;

      expect(lines).toHaveLength(3);
      expect(lines[0]!.pvIndex).toBe(1);
      expect(lines[0]!.score).toEqual({ type: "cp", value: 35 });
      expect(lines[0]!.moves).toEqual(["e2e4", "e7e5", "g1f3"]);
    });

    it("rejects when not initialized", async () => {
      await expect(
        manager.analyzePosition("some fen", TEST_CONFIG)
      ).rejects.toThrow("not initialized");
    });
  });

  describe("analyzeGame", () => {
    it("analyzes all positions and reports progress", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      const fens = [
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
      ];

      const progressCalls: { total: number; current: number }[] = [];
      const positionCalls: number[] = [];

      const resultPromise = manager.analyzeGame(
        fens,
        TEST_CONFIG,
        (p) => progressCalls.push({ total: p.total, current: p.current }),
        (e) => positionCalls.push(e.moveIndex)
      );

      // Run through all timers for each position
      await vi.runAllTimersAsync();
      await vi.runAllTimersAsync();

      const results = await resultPromise;

      expect(results).toHaveLength(2);
      expect(results[0]!.moveIndex).toBe(-1); // Start position
      expect(results[1]!.moveIndex).toBe(0); // After first move
      expect(positionCalls).toEqual([-1, 0]);
    });
  });

  describe("timeout", () => {
    it("rejects after timeout when worker hangs", async () => {
      vi.stubGlobal(
        "Worker",
        class extends HangingMockWorker {
          constructor() {
            super();
          }
        }
      );
      const hangManager = new AnalysisManager();

      const initPromise = hangManager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      const analyzePromise = hangManager.analyzePosition(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        TEST_CONFIG
      );

      // Set up expectation before advancing timers to avoid unhandled rejection
      const expectation = expect(analyzePromise).rejects.toThrow("timed out");

      // Advance past the 30s timeout
      await vi.advanceTimersByTimeAsync(30_000);

      await expectation;
      hangManager.destroy();
    });

    it("clears timeout on normal completion", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      const linesPromise = manager.analyzePosition(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        TEST_CONFIG
      );
      await vi.runAllTimersAsync();
      const lines = await linesPromise;

      // If timeout was not cleared, advancing timers would cause issues
      expect(lines).toHaveLength(3);
      // No pending timers should remain
      expect(vi.getTimerCount()).toBe(0);
    });

    it("analyzeGame continues past single-position timeout", async () => {
      // First call: use hanging worker for init, then swap
      let callCount = 0;
      vi.stubGlobal(
        "Worker",
        class {
          onmessage: ((e: MessageEvent) => void) | null = null;
          onerror: ((e: ErrorEvent) => void) | null = null;

          postMessage(msg: string) {
            if (msg === "uci") {
              setTimeout(() => {
                this.onmessage?.({ data: "uciok" } as MessageEvent);
              }, 0);
            }
            if (msg.startsWith("go ")) {
              callCount++;
              if (callCount === 1) {
                // First position: hang (timeout)
                return;
              }
              // Subsequent positions: respond normally
              setTimeout(() => {
                this.onmessage?.({
                  data: "info depth 18 multipv 1 score cp 35 pv e2e4 e7e5 g1f3",
                } as MessageEvent);
                this.onmessage?.({
                  data: "bestmove e2e4 ponder e7e5",
                } as MessageEvent);
              }, 0);
            }
          }

          terminate() {}
        }
      );

      const gameManager = new AnalysisManager();
      const initPromise = gameManager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      const fens = [
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
      ];

      const resultPromise = gameManager.analyzeGame(fens, TEST_CONFIG);

      // Advance past timeout for first position
      await vi.advanceTimersByTimeAsync(30_000);
      // Let second position complete
      await vi.runAllTimersAsync();

      const results = await resultPromise;

      // Only second position should have results (first timed out)
      expect(results).toHaveLength(1);
      expect(results[0]!.moveIndex).toBe(0);

      gameManager.destroy();
    });
  });

  describe("cancel", () => {
    it("does not throw when called", async () => {
      const initPromise = manager.init();
      await vi.runAllTimersAsync();
      await initPromise;

      expect(() => manager.cancel()).not.toThrow();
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
  });
});
