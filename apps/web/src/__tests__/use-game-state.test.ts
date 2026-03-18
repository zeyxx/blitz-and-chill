import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { GameState, ClockState, MoveRecord, PieceColor } from "@blitzchill/shared";

// ---------------------------------------------------------------------------
// Mock socket with handler registry so tests can fire events
// ---------------------------------------------------------------------------
type Handler = (...args: unknown[]) => void;

const handlers: Map<string, Set<Handler>> = new Map();
const onceHandlers: Map<string, Set<Handler>> = new Map();

function addHandler(map: Map<string, Set<Handler>>, event: string, fn: Handler) {
  if (!map.has(event)) map.set(event, new Set());
  map.get(event)!.add(fn);
}

function removeHandler(map: Map<string, Set<Handler>>, event: string, fn: Handler) {
  map.get(event)?.delete(fn);
}

/** Fire an event on the mock socket — invokes both `on` and `once` handlers */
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
  connect: vi.fn(),
  on: vi.fn((event: string, fn: Handler) => addHandler(handlers, event, fn)),
  off: vi.fn((event: string, fn: Handler) => removeHandler(handlers, event, fn)),
  once: vi.fn((event: string, fn: Handler) => addHandler(onceHandlers, event, fn)),
  emit: vi.fn(),
};

const mockGetSocket = vi.fn(() => mockSocket);
const mockIsClientSide = vi.fn(() => true);

vi.mock("@/lib/socket", () => ({
  getSocket: (...args: unknown[]) => mockGetSocket(...args),
  isClientSide: (...args: unknown[]) => mockIsClientSide(...args),
}));

// Mock createChessInstance — return an object with isCheck() that returns false
const mockIsCheck = vi.fn(() => false);
vi.mock("@blitzchill/shared", async () => {
  const actual = await vi.importActual<typeof import("@blitzchill/shared")>("@blitzchill/shared");
  return {
    ...actual,
    createChessInstance: () => ({ isCheck: mockIsCheck }),
  };
});

// Import after mocks
import { useGameState } from "../hooks/useGameState";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeMockGameState(overrides: Partial<GameState> = {}): GameState {
  return {
    gameId: "test-game",
    config: {
      mode: "online",
      timeControl: { base: 300, increment: 3, label: "5+3", preset: "blitz" },
      stake: 0,
    },
    status: "waiting",
    result: null,
    endReason: null,
    white: { id: "mock-socket-id", username: "Player1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
    black: null,
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: [],
    turn: "w",
    moveCount: 0,
    clock: { whiteMs: 300000, blackMs: 300000, activeColor: null, lastSyncAt: Date.now() },
    drawOfferFrom: null,
    spectatorCount: 0,
    ...overrides,
  };
}

/** Helper: render the hook with a gameId and auto-invoke the join ack */
function renderWithJoin(
  gameId: string = "test-game",
  ackState: GameState | null = makeMockGameState(),
) {
  mockSocket.emit.mockImplementation(
    (event: string, _data: unknown, ack?: (state: GameState | null) => void) => {
      if (event === "game:join" && ack) {
        ack(ackState);
      }
    },
  );

  const hook = renderHook(
    ({ id }: { id: string | null }) => useGameState(id),
    { initialProps: { id: gameId } },
  );

  return hook;
}

beforeEach(() => {
  vi.clearAllMocks();
  handlers.clear();
  onceHandlers.clear();
  mockSocket.id = "mock-socket-id";
  mockSocket.connected = true;
  mockSocket.connect.mockReset();
  mockSocket.on.mockReset().mockImplementation((event: string, fn: Handler) => addHandler(handlers, event, fn));
  mockSocket.off.mockReset().mockImplementation((event: string, fn: Handler) => removeHandler(handlers, event, fn));
  mockSocket.once.mockReset().mockImplementation((event: string, fn: Handler) => addHandler(onceHandlers, event, fn));
  mockSocket.emit.mockReset();
  mockGetSocket.mockReturnValue(mockSocket);
  mockIsClientSide.mockReturnValue(true);
  mockIsCheck.mockReturnValue(false);
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("useGameState", () => {
  // =========================================================================
  // SSR / null gameId
  // =========================================================================
  describe("SSR / null gameId", () => {
    it("returns null game and no error when gameId is null", () => {
      const { result } = renderHook(() => useGameState(null));

      expect(result.current.game).toBeNull();
      expect(result.current.error).toBeNull();
      expect(result.current.playerColor).toBeNull();
    });

    it("does not call getSocket when isClientSide returns false", () => {
      mockIsClientSide.mockReturnValue(false);

      renderHook(() => useGameState("some-game"));

      expect(mockGetSocket).not.toHaveBeenCalled();
    });
  });

  // =========================================================================
  // Join flow
  // =========================================================================
  describe("Join flow", () => {
    it("joins the game on mount when socket is connected (emits game:join)", () => {
      mockSocket.emit.mockImplementation(() => {});

      renderHook(() => useGameState("test-game"));

      expect(mockSocket.emit).toHaveBeenCalledWith(
        "game:join",
        { gameId: "test-game" },
        expect.any(Function),
      );
    });

    it("sets playerColor to 'w' when state.white.id matches socket.id", () => {
      const state = makeMockGameState({
        white: { id: "mock-socket-id", username: "P1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
        black: { id: "other-id", username: "P2", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
      });

      const { result } = renderWithJoin("test-game", state);

      expect(result.current.playerColor).toBe("w");
    });

    it("sets playerColor to 'b' when state.black.id matches socket.id", () => {
      const state = makeMockGameState({
        white: { id: "other-id", username: "P2", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
        black: { id: "mock-socket-id", username: "P1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
      });

      const { result } = renderWithJoin("test-game", state);

      expect(result.current.playerColor).toBe("b");
    });

    it("sets error 'Game not found' when ack returns null", () => {
      const { result } = renderWithJoin("test-game", null);

      expect(result.current.error).toBe("Game not found");
      expect(result.current.game).toBeNull();
    });

    it("joins via socket.once('connect') when socket is not yet connected", () => {
      mockSocket.connected = false;
      mockSocket.emit.mockImplementation(
        (event: string, _data: unknown, ack?: (state: GameState | null) => void) => {
          if (event === "game:join" && ack) {
            ack(makeMockGameState());
          }
        },
      );

      const { result } = renderHook(() => useGameState("test-game"));

      // Should not have emitted yet (not connected)
      expect(mockSocket.emit).not.toHaveBeenCalledWith(
        "game:join",
        expect.anything(),
        expect.any(Function),
      );

      // Simulate connect
      act(() => {
        mockSocket.connected = true;
        fireEvent("connect");
      });

      // Now should have joined
      expect(mockSocket.emit).toHaveBeenCalledWith(
        "game:join",
        { gameId: "test-game" },
        expect.any(Function),
      );
      expect(result.current.game).not.toBeNull();
    });
  });

  // =========================================================================
  // Event handling
  // =========================================================================
  describe("Event handling", () => {
    it("game:state — updates game state", () => {
      const { result } = renderWithJoin();
      const updatedState = makeMockGameState({ status: "active", turn: "b" });

      act(() => {
        fireEvent("game:state", updatedState);
      });

      expect(result.current.game?.status).toBe("active");
      expect(result.current.game?.turn).toBe("b");
    });

    it("game:moved — appends move, updates fen/turn/clock, clears draw offers", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      // Set draw state first
      act(() => {
        result.current.setDrawOffered(true);
        result.current.setDrawOfferSent(true);
      });

      const move: MoveRecord = {
        moveNumber: 1,
        san: "e4",
        from: "e2",
        to: "e4",
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
        timeSpentMs: 1200,
        timestamp: Date.now(),
      };
      const newClock: ClockState = {
        whiteMs: 298800,
        blackMs: 300000,
        activeColor: "b",
        lastSyncAt: Date.now(),
      };

      act(() => {
        fireEvent("game:moved", {
          move,
          fen: move.fen,
          turn: "b" as PieceColor,
          clock: newClock,
        });
      });

      expect(result.current.game?.moves).toHaveLength(1);
      expect(result.current.game?.moves[0].san).toBe("e4");
      expect(result.current.game?.fen).toBe(move.fen);
      expect(result.current.game?.turn).toBe("b");
      expect(result.current.game?.clock).toEqual(newClock);
      expect(result.current.game?.drawOfferFrom).toBeNull();
      expect(result.current.drawOffered).toBe(false);
      expect(result.current.drawOfferSent).toBe(false);
    });

    it("game:over — sets status to completed, sets result and endReason", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      act(() => {
        fireEvent("game:over", { result: "white_win", reason: "checkmate" });
      });

      expect(result.current.game?.status).toBe("completed");
      expect(result.current.game?.result).toBe("white_win");
      expect(result.current.game?.endReason).toBe("checkmate");
    });

    it("game:clock — updates clock", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      const newClock: ClockState = {
        whiteMs: 250000,
        blackMs: 280000,
        activeColor: "w",
        lastSyncAt: Date.now(),
      };

      act(() => {
        fireEvent("game:clock", newClock);
      });

      expect(result.current.game?.clock).toEqual(newClock);
    });

    it("game:draw:offered from opponent — sets drawOffered=true", () => {
      // Player is white, opponent offers draw (from black)
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({
          status: "active",
          white: { id: "mock-socket-id", username: "P1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
          black: { id: "other-id", username: "P2", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
        }),
      );

      act(() => {
        fireEvent("game:draw:offered", { from: "b" });
      });

      expect(result.current.drawOffered).toBe(true);
      expect(result.current.drawOfferSent).toBe(false);
    });

    it("game:draw:offered from self — sets drawOfferSent=true", () => {
      // Player is white, self offers draw (from white)
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({
          status: "active",
          white: { id: "mock-socket-id", username: "P1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
          black: { id: "other-id", username: "P2", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false },
        }),
      );

      act(() => {
        fireEvent("game:draw:offered", { from: "w" });
      });

      expect(result.current.drawOfferSent).toBe(true);
      expect(result.current.drawOffered).toBe(false);
    });

    it("game:draw:declined — clears drawOffered and drawOfferSent", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      // Set draw state first
      act(() => {
        result.current.setDrawOffered(true);
        result.current.setDrawOfferSent(true);
      });
      expect(result.current.drawOffered).toBe(true);

      act(() => {
        fireEvent("game:draw:declined");
      });

      expect(result.current.drawOffered).toBe(false);
      expect(result.current.drawOfferSent).toBe(false);
    });

    it("game:opponent:disconnected — sets opponentDisconnected=true", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      act(() => {
        fireEvent("game:opponent:disconnected", { gracePeriodMs: 30000 });
      });

      expect(result.current.opponentDisconnected).toBe(true);
      expect(result.current.gracePeriodMs).toBe(30000);
    });

    it("game:opponent:reconnected — clears opponentDisconnected", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      // Disconnect first
      act(() => {
        fireEvent("game:opponent:disconnected", { gracePeriodMs: 30000 });
      });
      expect(result.current.opponentDisconnected).toBe(true);

      act(() => {
        fireEvent("game:opponent:reconnected");
      });

      expect(result.current.opponentDisconnected).toBe(false);
      expect(result.current.gracePeriodMs).toBe(0);
    });

    it("game:error — sets error message", () => {
      const { result } = renderWithJoin();

      act(() => {
        fireEvent("game:error", { code: "INVALID_MOVE", message: "Illegal move" });
      });

      expect(result.current.error).toBe("Illegal move");
    });

    it("game:spectators — updates spectatorCount in game state", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ spectatorCount: 0 }),
      );

      expect(result.current.game!.spectatorCount).toBe(0);

      act(() => {
        fireEvent("game:spectators", { count: 3 });
      });

      expect(result.current.game!.spectatorCount).toBe(3);
    });
  });

  // =========================================================================
  // Derived state
  // =========================================================================
  describe("Derived state", () => {
    it("isWaiting is true when status=waiting", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "waiting" }),
      );

      expect(result.current.isWaiting).toBe(true);
      expect(result.current.isActive).toBe(false);
      expect(result.current.isOver).toBe(false);
    });

    it("isActive is true when status=active", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "active" }),
      );

      expect(result.current.isActive).toBe(true);
      expect(result.current.isWaiting).toBe(false);
      expect(result.current.isOver).toBe(false);
    });

    it("isOver is true when status=completed", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "completed", result: "draw", endReason: "stalemate" }),
      );

      expect(result.current.isOver).toBe(true);
      expect(result.current.isActive).toBe(false);
      expect(result.current.isWaiting).toBe(false);
    });

    it("isOver is true when status=abandoned", () => {
      const { result } = renderWithJoin(
        "test-game",
        makeMockGameState({ status: "abandoned", result: "white_win", endReason: "abandoned" }),
      );

      expect(result.current.isOver).toBe(true);
    });

    it("isCheck is derived from FEN via createChessInstance", () => {
      mockIsCheck.mockReturnValue(true);

      const { result } = renderWithJoin();

      expect(result.current.isCheck).toBe(true);
    });
  });

  // =========================================================================
  // Cleanup
  // =========================================================================
  describe("Cleanup", () => {
    it("removes all event listeners on unmount", () => {
      const { unmount } = renderWithJoin();

      unmount();

      // All 11 events should be unregistered
      const offCalls = mockSocket.off.mock.calls.map((c: unknown[]) => c[0] as string);
      expect(offCalls).toContain("connect");
      expect(offCalls).toContain("game:state");
      expect(offCalls).toContain("game:moved");
      expect(offCalls).toContain("game:over");
      expect(offCalls).toContain("game:clock");
      expect(offCalls).toContain("game:draw:offered");
      expect(offCalls).toContain("game:draw:declined");
      expect(offCalls).toContain("game:opponent:disconnected");
      expect(offCalls).toContain("game:opponent:reconnected");
      expect(offCalls).toContain("game:spectators");
      expect(offCalls).toContain("game:error");
    });

    it("activeRef prevents state updates after unmount", () => {
      const { result, unmount } = renderWithJoin();

      // Capture game value before unmount
      const gameBefore = result.current.game;

      unmount();

      // Fire events after unmount — should not throw or update
      act(() => {
        fireEvent("game:state", makeMockGameState({ status: "active" }));
        fireEvent("game:error", { code: "ERR", message: "Should be ignored" });
      });

      // Values should remain as they were (no crash is the key assertion)
      // After unmount result.current is stale but no error should occur
      expect(gameBefore).not.toBeNull();
    });
  });

  // =========================================================================
  // Auto-rejoin
  // =========================================================================
  describe("Auto-rejoin", () => {
    it("re-emits game:join when socket reconnects after initial join", () => {
      const { result } = renderWithJoin();

      // Initial join should have happened
      expect(mockSocket.emit).toHaveBeenCalledTimes(1);
      expect(result.current.game).not.toBeNull();

      // Clear emit call history
      mockSocket.emit.mockClear();

      // Set up ack for rejoin
      mockSocket.emit.mockImplementation(
        (event: string, _data: unknown, ack?: (state: GameState | null) => void) => {
          if (event === "game:join" && ack) {
            ack(makeMockGameState({ status: "active" }));
          }
        },
      );

      // Simulate reconnect
      act(() => {
        fireEvent("connect");
      });

      // Should have re-emitted game:join
      expect(mockSocket.emit).toHaveBeenCalledWith(
        "game:join",
        { gameId: "test-game" },
        expect.any(Function),
      );
    });
  });
});
