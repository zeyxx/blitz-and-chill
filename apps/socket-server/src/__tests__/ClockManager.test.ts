import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { ClockManager } from "../game/ClockManager.js";

const BASE_MS = 300_000; // 5 minutes
const INC_MS = 3_000;   // 3 seconds

describe("ClockManager", () => {
  let clock: ClockManager;

  beforeEach(() => {
    vi.useFakeTimers();
    clock = new ClockManager(BASE_MS, INC_MS);
  });

  afterEach(() => {
    clock.stop();
    vi.useRealTimers();
  });

  describe("initial state", () => {
    it("reflects base time for both sides before start", () => {
      const state = clock.getState();
      expect(state.whiteMs).toBe(BASE_MS);
      expect(state.blackMs).toBe(BASE_MS);
      expect(state.activeColor).toBeNull();
    });
  });

  describe("start", () => {
    it("activates white on start", () => {
      clock.start();
      const state = clock.getState();
      expect(state.activeColor).toBe("w");
    });

    it("deducts elapsed from white's time as time passes", () => {
      clock.start();
      vi.advanceTimersByTime(5_000);
      const state = clock.getState();
      expect(state.whiteMs).toBeLessThan(BASE_MS);
      expect(state.whiteMs).toBeCloseTo(BASE_MS - 5_000, -1);
    });
  });

  describe("recordMove", () => {
    it("deducts elapsed from mover and adds increment", () => {
      clock.start();
      vi.advanceTimersByTime(10_000); // white thinks for 10s

      clock.recordMove("w");

      const state = clock.getState();
      // White: 300_000 - 10_000 + 3_000 = 293_000
      expect(state.whiteMs).toBeCloseTo(293_000, -1);
      // Black unchanged
      expect(state.blackMs).toBeCloseTo(BASE_MS, -1);
    });

    it("switches active color after move", () => {
      clock.start();
      clock.recordMove("w");
      expect(clock.getState().activeColor).toBe("b");

      clock.recordMove("b");
      expect(clock.getState().activeColor).toBe("w");
    });

    it("returns elapsed time for the move record", () => {
      clock.start();
      vi.advanceTimersByTime(8_000);
      const elapsed = clock.recordMove("w");
      expect(elapsed).toBeCloseTo(8_000, -1);
    });

    it("applies increment correctly for black", () => {
      clock.start();
      clock.recordMove("w"); // white moves instantly
      vi.advanceTimersByTime(15_000); // black thinks for 15s

      clock.recordMove("b");

      const state = clock.getState();
      // Black: 300_000 - 15_000 + 3_000 = 288_000
      expect(state.blackMs).toBeCloseTo(288_000, -1);
    });
  });

  describe("timeout", () => {
    it("fires onTimeout with 'w' when white's time expires", () => {
      const onTimeout = vi.fn();
      clock.onTimeout = onTimeout;
      clock.start();

      // Advance past white's time
      vi.advanceTimersByTime(BASE_MS + 2_000);

      expect(onTimeout).toHaveBeenCalledWith("w");
      expect(onTimeout).toHaveBeenCalledTimes(1);
    });

    it("fires onTimeout with 'b' when black's time expires", () => {
      const onTimeout = vi.fn();
      clock.onTimeout = onTimeout;
      clock.start();

      // White moves immediately so black's clock runs
      clock.recordMove("w");
      vi.advanceTimersByTime(BASE_MS + 2_000);

      expect(onTimeout).toHaveBeenCalledWith("b");
    });

    it("stops the clock after timeout", () => {
      const onTimeout = vi.fn();
      clock.onTimeout = onTimeout;
      clock.start();

      vi.advanceTimersByTime(BASE_MS + 2_000);
      expect(clock.getState().activeColor).toBeNull();
    });

    it("does not fire onTimeout more than once", () => {
      const onTimeout = vi.fn();
      clock.onTimeout = onTimeout;
      clock.start();

      vi.advanceTimersByTime(BASE_MS + 10_000);
      expect(onTimeout).toHaveBeenCalledTimes(1);
    });
  });

  describe("sync", () => {
    it("fires onSync every 5 ticks", () => {
      const onSync = vi.fn();
      clock.onSync = onSync;
      clock.start();

      vi.advanceTimersByTime(5_000);
      expect(onSync).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(5_000);
      expect(onSync).toHaveBeenCalledTimes(2);
    });
  });

  describe("stop", () => {
    it("freezes activeColor to null after stop", () => {
      clock.start();
      clock.stop();
      expect(clock.getState().activeColor).toBeNull();
    });

    it("is idempotent", () => {
      clock.start();
      clock.stop();
      clock.stop(); // no error
    });
  });
});
