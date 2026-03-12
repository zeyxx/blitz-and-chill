import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useClock } from "../hooks/useClock";
import type { TimeControl } from "@blitzchill/shared";

describe("useClock", () => {
  let rafCallback: (() => void) | null = null;
  let performanceNowValue = 0;
  let rafIdCounter = 0;

  beforeEach(() => {
    performanceNowValue = 0;
    rafCallback = null;
    rafIdCounter = 0;

    // Must mock before any renderHook call
    vi.spyOn(performance, "now").mockImplementation(() => performanceNowValue);

    // requestAnimationFrame: capture the latest callback, return an incrementing id
    vi.stubGlobal("requestAnimationFrame", (cb: () => void) => {
      rafCallback = cb;
      return ++rafIdCounter;
    });

    // cancelAnimationFrame: no-op (clear the callback)
    vi.stubGlobal("cancelAnimationFrame", (_id: number) => {
      rafCallback = null;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Simulate a rAF tick at a given time offset */
  function tickAt(ms: number) {
    performanceNowValue = ms;
    const cb = rafCallback;
    rafCallback = null;
    cb?.();
  }

  const blitz5: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

  describe("initialization", () => {
    it("initializes with correct times from timeControl", () => {
      const { result } = renderHook(() => useClock(blitz5));
      expect(result.current.whiteMs).toBe(300_000);
      expect(result.current.blackMs).toBe(300_000);
      expect(result.current.isRunning).toBe(false);
      expect(result.current.activeSide).toBeNull();
      expect(result.current.flagged).toBeNull();
    });

    it("handles null timeControl with default 300s", () => {
      const { result } = renderHook(() => useClock(null));
      expect(result.current.whiteMs).toBe(300_000);
      expect(result.current.blackMs).toBe(300_000);
    });

    it("handles 1+0 bullet", () => {
      const bullet: TimeControl = { base: 60, increment: 0, label: "1+0", preset: "bullet" };
      const { result } = renderHook(() => useClock(bullet));
      expect(result.current.whiteMs).toBe(60_000);
      expect(result.current.blackMs).toBe(60_000);
    });
  });

  describe("start", () => {
    it("starts the clock for white", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("w");
      });
      expect(result.current.isRunning).toBe(true);
      expect(result.current.activeSide).toBe("w");
    });

    it("starts the clock for black", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("b");
      });
      expect(result.current.isRunning).toBe(true);
      expect(result.current.activeSide).toBe("b");
    });
  });

  describe("pause", () => {
    it("stops the clock", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("w");
      });
      expect(result.current.isRunning).toBe(true);

      act(() => {
        result.current.pause();
      });
      expect(result.current.isRunning).toBe(false);
      expect(result.current.activeSide).toBeNull();
    });
  });

  describe("tick — time decrement", () => {
    it("decrements white time when white is active", () => {
      const { result } = renderHook(() => useClock(blitz5));

      // start at t=0
      performanceNowValue = 0;
      act(() => {
        result.current.start("w");
      });

      // Simulate a tick at t=500ms (above sync threshold of 100ms)
      act(() => {
        tickAt(500);
      });

      // Another tick to trigger sync
      act(() => {
        tickAt(1100);
      });

      expect(result.current.whiteMs).toBeLessThan(300_000);
      expect(result.current.blackMs).toBe(300_000);
    });

    it("decrements black time when black is active", () => {
      const { result } = renderHook(() => useClock(blitz5));

      performanceNowValue = 0;
      act(() => {
        result.current.start("b");
      });

      act(() => {
        tickAt(500);
      });
      act(() => {
        tickAt(1100);
      });

      expect(result.current.blackMs).toBeLessThan(300_000);
      expect(result.current.whiteMs).toBe(300_000);
    });
  });

  describe("switchTurn", () => {
    it("switches from white to black", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("w");
      });

      act(() => {
        result.current.switchTurn();
      });

      expect(result.current.activeSide).toBe("b");
    });

    it("switches from black to white", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("b");
      });

      act(() => {
        result.current.switchTurn();
      });

      expect(result.current.activeSide).toBe("w");
    });

    it("applies increment to the side that just moved", () => {
      const { result } = renderHook(() => useClock(blitz5));

      performanceNowValue = 0;
      act(() => {
        result.current.start("w");
      });

      // Tick 1 second
      act(() => {
        tickAt(1000);
      });

      // Switch — white gets +3s increment
      act(() => {
        result.current.switchTurn();
      });

      // White time = 300_000 - 1000 + 3000 = 302_000
      expect(result.current.whiteMs).toBe(302_000);
    });

    it("does not switch if a side is flagged", () => {
      const ultraBullet: TimeControl = { base: 1, increment: 0, label: "0+1", preset: "bullet" }; // 1 second
      const { result } = renderHook(() => useClock(ultraBullet));

      performanceNowValue = 0;
      act(() => {
        result.current.start("w");
      });

      // Drain white's time
      act(() => {
        tickAt(1100);
      });

      expect(result.current.flagged).toBe("w");

      // switchTurn should be a no-op
      act(() => {
        result.current.switchTurn();
      });

      expect(result.current.flagged).toBe("w");
    });
  });

  describe("flagging", () => {
    it("detects white flag (time runs out)", () => {
      const shortClock: TimeControl = { base: 1, increment: 0, label: "0+1", preset: "bullet" };
      const { result } = renderHook(() => useClock(shortClock));

      performanceNowValue = 0;
      act(() => {
        result.current.start("w");
      });

      // Drain white's time past 0
      act(() => {
        tickAt(1100);
      });

      expect(result.current.flagged).toBe("w");
      expect(result.current.isRunning).toBe(false);
    });

    it("detects black flag", () => {
      const shortClock: TimeControl = { base: 1, increment: 0, label: "0+1", preset: "bullet" };
      const { result } = renderHook(() => useClock(shortClock));

      performanceNowValue = 0;
      act(() => {
        result.current.start("b");
      });

      act(() => {
        tickAt(1100);
      });

      expect(result.current.flagged).toBe("b");
      expect(result.current.isRunning).toBe(false);
    });

    it("returns null when no one is flagged", () => {
      const { result } = renderHook(() => useClock(blitz5));
      expect(result.current.flagged).toBeNull();
    });
  });

  describe("reset", () => {
    it("resets times to base", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("w");
      });
      act(() => {
        tickAt(5000);
      });

      act(() => {
        result.current.reset();
      });

      expect(result.current.whiteMs).toBe(300_000);
      expect(result.current.blackMs).toBe(300_000);
      expect(result.current.isRunning).toBe(false);
      expect(result.current.activeSide).toBeNull();
    });

    it("accepts a new time control", () => {
      const { result } = renderHook(() => useClock(blitz5));
      const bullet: TimeControl = { base: 60, increment: 0, label: "1+0", preset: "bullet" };

      act(() => {
        result.current.reset(bullet);
      });

      expect(result.current.whiteMs).toBe(60_000);
      expect(result.current.blackMs).toBe(60_000);
    });

    it("stops the clock when reset", () => {
      const { result } = renderHook(() => useClock(blitz5));
      act(() => {
        result.current.start("w");
      });
      expect(result.current.isRunning).toBe(true);

      act(() => {
        result.current.reset();
      });
      expect(result.current.isRunning).toBe(false);
    });
  });

  describe("timeControl change", () => {
    it("resets when timeControl prop changes", () => {
      const bullet: TimeControl = { base: 60, increment: 0, label: "1+0", preset: "bullet" };
      const { result, rerender } = renderHook(
        ({ tc }) => useClock(tc),
        { initialProps: { tc: blitz5 as TimeControl | null } }
      );

      expect(result.current.whiteMs).toBe(300_000);

      rerender({ tc: bullet });

      expect(result.current.whiteMs).toBe(60_000);
      expect(result.current.blackMs).toBe(60_000);
    });
  });
});
