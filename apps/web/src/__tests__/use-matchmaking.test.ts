import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { TimeControl } from "@blitzchill/shared";
import { useMatchmaking, type MatchFoundData } from "../hooks/useMatchmaking";

// --- Mock socket ---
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

describe("useMatchmaking", () => {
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

  it("initial state is not searching", () => {
    const { result } = renderHook(() => useMatchmaking());

    expect(result.current.isSearching).toBe(false);
    expect(result.current.queuePosition).toBeNull();
    expect(result.current.searchTimeMs).toBe(0);
    expect(result.current.error).toBeNull();
  });

  it("joinQueue emits matchmaking:join and sets isSearching", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    expect(mockSocket.emit).toHaveBeenCalledWith("matchmaking:join", {
      timeControl: BLITZ_TC,
      stake: 0,
    });
    expect(result.current.isSearching).toBe(true);
  });

  it("joinQueue connects socket if not connected", () => {
    mockSocket.connected = false;
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    expect(mockSocket.connect).toHaveBeenCalled();
  });

  it("leaveQueue emits matchmaking:leave and resets state", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });
    expect(result.current.isSearching).toBe(true);

    act(() => {
      result.current.leaveQueue();
    });

    expect(mockSocket.emit).toHaveBeenCalledWith("matchmaking:leave");
    expect(result.current.isSearching).toBe(false);
  });

  it("matchmaking:queued updates queuePosition", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    act(() => {
      fireEvent("matchmaking:queued", { position: 3 });
    });

    expect(result.current.queuePosition).toBe(3);
  });

  it("matchmaking:found calls onMatchFound callback and resets state", () => {
    const onMatchFound = vi.fn();
    const { result } = renderHook(() => useMatchmaking(onMatchFound));

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    const matchData: MatchFoundData = {
      gameId: "game-123",
      opponent: { id: "opp", username: "Guest-OPP1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
      yourColor: "w",
      timeControl: BLITZ_TC,
    };

    act(() => {
      fireEvent("matchmaking:found", matchData);
    });

    expect(onMatchFound).toHaveBeenCalledWith(matchData);
    expect(result.current.isSearching).toBe(false);
  });

  it("matchmaking:cancelled with non-user reason sets error", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    act(() => {
      fireEvent("matchmaking:cancelled", { reason: "rate_limited" });
    });

    expect(result.current.isSearching).toBe(false);
    expect(result.current.error).toBe("rate_limited");
  });

  it("matchmaking:cancelled with user_cancelled does NOT set error", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    act(() => {
      fireEvent("matchmaking:cancelled", { reason: "user_cancelled" });
    });

    expect(result.current.error).toBeNull();
  });

  it("search timer increments every second", () => {
    const { result } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    expect(result.current.searchTimeMs).toBe(0);

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(result.current.searchTimeMs).toBeGreaterThanOrEqual(2000);
  });

  it("cleanup emits matchmaking:leave on unmount if searching", () => {
    const { result, unmount } = renderHook(() => useMatchmaking());

    act(() => {
      result.current.joinQueue(BLITZ_TC);
    });

    mockSocket.emit.mockClear();
    unmount();

    expect(mockSocket.emit).toHaveBeenCalledWith("matchmaking:leave");
  });

  it("cleanup does NOT emit matchmaking:leave on unmount if not searching", () => {
    const { unmount } = renderHook(() => useMatchmaking());

    mockSocket.emit.mockClear();
    unmount();

    expect(mockSocket.emit).not.toHaveBeenCalledWith("matchmaking:leave");
  });
});
