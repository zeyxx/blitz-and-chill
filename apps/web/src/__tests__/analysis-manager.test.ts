import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AnalysisManager } from "../lib/chess/analysis-manager";
import type { AnalysisConfig } from "@blitzchill/shared";

const TEST_CONFIG: AnalysisConfig = {
  depth: 18,
  multiPV: 3,
  label: "Test",
  preset: "quick",
};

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
