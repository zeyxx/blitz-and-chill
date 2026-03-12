"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import type { TimeControl } from "@blitzchill/shared";

export interface ClockTimes {
  whiteMs: number;
  blackMs: number;
}

interface ClockState {
  times: ClockTimes;
  isRunning: boolean;
  activeSide: "w" | "b" | null;
}

/**
 * Isolated chess clock hook.
 * Uses useRef for mutable time values inside the animation loop
 * to avoid stale closure bugs with setInterval/useState.
 */
export function useClock(timeControl: TimeControl | null) {
  const baseMs = (timeControl?.base ?? 300) * 1000;
  const incrementMs = (timeControl?.increment ?? 0) * 1000;

  // Mutable refs for the animation loop (no stale closures)
  const whiteRef = useRef(baseMs);
  const blackRef = useRef(baseMs);
  const activeSideRef = useRef<"w" | "b" | null>(null);
  const lastTickRef = useRef<number>(0);
  const lastSyncRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  // React state for rendering (updated from the animation loop)
  const [state, setState] = useState<ClockState>({
    times: { whiteMs: baseMs, blackMs: baseMs },
    isRunning: false,
    activeSide: null,
  });

  // Callback to sync refs → React state
  const syncState = useCallback(() => {
    setState({
      times: {
        whiteMs: Math.max(0, whiteRef.current),
        blackMs: Math.max(0, blackRef.current),
      },
      isRunning: activeSideRef.current !== null,
      activeSide: activeSideRef.current,
    });
  }, []);

  // The tick function — runs via requestAnimationFrame, syncs to React at ~10fps
  const tick = useCallback(() => {
    if (activeSideRef.current === null) return;

    const now = performance.now();
    const delta = now - lastTickRef.current;
    lastTickRef.current = now;

    if (activeSideRef.current === "w") {
      whiteRef.current -= delta;
    } else {
      blackRef.current -= delta;
    }

    // Check for timeout
    if (whiteRef.current <= 0 || blackRef.current <= 0) {
      activeSideRef.current = null;
      syncState();
      return;
    }

    // Throttle React state syncs to every 100ms (or every tick under 10s)
    const activeTime = activeSideRef.current === "w" ? whiteRef.current : blackRef.current;
    const syncInterval = activeTime < 10_000 ? 50 : 100; // faster updates under 10s
    if (now - lastSyncRef.current >= syncInterval) {
      lastSyncRef.current = now;
      syncState();
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [syncState]);

  // Start the clock for a given side
  const start = useCallback(
    (side: "w" | "b") => {
      activeSideRef.current = side;
      lastTickRef.current = performance.now();
      rafRef.current = requestAnimationFrame(tick);
      syncState();
    },
    [tick, syncState]
  );

  // Pause the clock
  const pause = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    activeSideRef.current = null;
    syncState();
  }, [syncState]);

  // Switch turn: stop current side's clock, apply increment, start other side
  const switchTurn = useCallback(() => {
    // Don't switch if already flagged
    if (whiteRef.current <= 0 || blackRef.current <= 0) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prevSide = activeSideRef.current;
    if (prevSide === "w") {
      whiteRef.current += incrementMs;
      activeSideRef.current = "b";
    } else if (prevSide === "b") {
      blackRef.current += incrementMs;
      activeSideRef.current = "w";
    }

    lastTickRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
    syncState();
  }, [incrementMs, tick, syncState]);

  // Reset the clock
  const reset = useCallback(
    (newTimeControl?: TimeControl) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const newBase = (newTimeControl?.base ?? timeControl?.base ?? 300) * 1000;
      whiteRef.current = newBase;
      blackRef.current = newBase;
      activeSideRef.current = null;
      lastTickRef.current = 0;
      syncState();
    },
    [timeControl, syncState]
  );

  // Reset when timeControl changes
  useEffect(() => {
    if (timeControl) {
      const newBase = timeControl.base * 1000;
      whiteRef.current = newBase;
      blackRef.current = newBase;
      activeSideRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      syncState();
    }
  }, [timeControl, syncState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  /** Has either side flagged (time ran out)? */
  const flagged: "w" | "b" | null =
    state.times.whiteMs <= 0 ? "w" : state.times.blackMs <= 0 ? "b" : null;

  return {
    ...state.times,
    isRunning: state.isRunning,
    activeSide: state.activeSide,
    flagged,
    start,
    pause,
    switchTurn,
    reset,
  };
}
