import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { TimeControl } from "@blitzchill/shared";
import { useMatchmaking } from "../hooks/useMatchmaking";

// --- Mock socket (same pattern as use-matchmaking.test.ts) ---
const handlers = new Map<string, Set<Function>>();
const onceHandlers = new Map<string, Set<Function>>();

function addHandler(map: Map<string, Set<Function>>, event: string, fn: Function) {
  if (!map.has(event)) map.set(event, new Set());
  map.get(event)!.add(fn);
}

function removeHandler(map: Map<string, Set<Function>>, event: string, fn: Function) {
  map.get(event)?.delete(fn);
}

function fireEvent(event: string, ...args: unknown[]) {
  handlers.get(event)?.forEach((fn) => fn(...args));
  const once = onceHandlers.get(event);
  if (once) {
    once.forEach((fn) => fn(...args));
    once.clear();
  }
}

const mockSocket = {
  id: "mock-socket-id",
  connected: true,
  on: vi.fn((event: string, fn: Function) => addHandler(handlers, event, fn)),
  off: vi.fn((event: string, fn: Function) => removeHandler(handlers, event, fn)),
  once: vi.fn((event: string, fn: Function) => addHandler(onceHandlers, event, fn)),
  emit: vi.fn(),
  connect: vi.fn(),
};

vi.mock("@/lib/socket", () => ({
  getSocket: () => mockSocket,
  isClientSide: () => true,
}));

const BLITZ_TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

describe("Matchmaking AI fallback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    handlers.clear();
    onceHandlers.clear();
    mockSocket.connected = true;
    mockSocket.emit.mockClear();
    mockSocket.connect.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("showFallback is false initially", () => {
    const { result } = renderHook(() => useMatchmaking());
    expect(result.current.showFallback).toBe(false);
  });

  it("showFallback remains false before 30s", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
      // Ack the queue join
      fireEvent("matchmaking:queued", { position: 1 });
    });

    // 29 seconds — not yet
    act(() => { vi.advanceTimersByTime(29_000); });
    expect(result.current.showFallback).toBe(false);
  });

  it("showFallback becomes true after 30s", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
      fireEvent("matchmaking:queued", { position: 1 });
    });

    // 31 seconds — fallback should show
    act(() => { vi.advanceTimersByTime(31_000); });
    expect(result.current.showFallback).toBe(true);
  });

  it("showFallback resets when leaving queue", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
      fireEvent("matchmaking:queued", { position: 1 });
    });

    act(() => { vi.advanceTimersByTime(31_000); });
    expect(result.current.showFallback).toBe(true);

    act(() => { result.current.leaveQueue(); });
    expect(result.current.showFallback).toBe(false);
  });

  it("showFallback resets when match is found", () => {
    const onMatch = vi.fn();
    const { result } = renderHook(() => useMatchmaking(onMatch));

    act(() => {
      result.current.joinQueue(BLITZ_TC);
      fireEvent("matchmaking:queued", { position: 1 });
    });

    act(() => { vi.advanceTimersByTime(31_000); });
    expect(result.current.showFallback).toBe(true);

    // Match found — fallback should reset
    act(() => {
      fireEvent("matchmaking:found", {
        gameId: "abc123",
        opponent: { id: "opp", username: "Bob", rating: 1500, rd: 100 },
        yourColor: "w",
        timeControl: BLITZ_TC,
      });
    });
    expect(result.current.showFallback).toBe(false);
  });
});
