import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mock return values for sub-hooks
// ---------------------------------------------------------------------------
const mockSetDrawOffered = vi.fn();
const mockSetDrawOfferSent = vi.fn();

const mockUseSocket = vi.fn(() => ({
  socket: null,
  isConnected: true,
}));

const mockUseGameState = vi.fn((_gameId?: string | null) => ({
  game: null,
  playerColor: null,
  isCheck: false,
  isWaiting: false,
  isActive: false,
  isOver: false,
  drawOffered: false,
  drawOfferSent: false,
  opponentDisconnected: false,
  gracePeriodMs: 0,
  error: null,
  setDrawOffered: mockSetDrawOffered,
  setDrawOfferSent: mockSetDrawOfferSent,
}));

const mockMakeMove = vi.fn(async () => true);
const mockResign = vi.fn();
const mockOfferDraw = vi.fn();
const mockAcceptDraw = vi.fn();
const mockDeclineDraw = vi.fn();

const mockUseGameActions = vi.fn((_onDrawOfferSent?: () => void, _onDrawCleared?: () => void) => ({
  makeMove: mockMakeMove,
  resign: mockResign,
  offerDraw: mockOfferDraw,
  acceptDraw: mockAcceptDraw,
  declineDraw: mockDeclineDraw,
}));

// ---------------------------------------------------------------------------
// Mock the 3 sub-hooks
// ---------------------------------------------------------------------------
vi.mock("@/hooks/useSocket", () => ({
  useSocket: () => mockUseSocket(),
}));

vi.mock("@/hooks/useGameState", () => ({
  useGameState: (gameId: string | null) => mockUseGameState(gameId),
}));

vi.mock("@/hooks/useGameActions", () => ({
  useGameActions: (a: () => void, b: () => void) => mockUseGameActions(a, b),
}));

// Import after mocks
import { useOnlineGame } from "../hooks/useOnlineGame";

beforeEach(() => {
  vi.clearAllMocks();

  mockUseSocket.mockReturnValue({ socket: null, isConnected: true });

  mockUseGameState.mockReturnValue({
    game: null,
    playerColor: null,
    isCheck: false,
    isWaiting: false,
    isActive: false,
    isOver: false,
    drawOffered: false,
    drawOfferSent: false,
    opponentDisconnected: false,
    gracePeriodMs: 0,
    error: null,
    setDrawOffered: mockSetDrawOffered,
    setDrawOfferSent: mockSetDrawOfferSent,
  });

  mockUseGameActions.mockReturnValue({
    makeMove: mockMakeMove,
    resign: mockResign,
    offerDraw: mockOfferDraw,
    acceptDraw: mockAcceptDraw,
    declineDraw: mockDeclineDraw,
  });
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("useOnlineGame", () => {
  it("returns all expected state fields", () => {
    const { result } = renderHook(() => useOnlineGame("test-game"));

    expect(result.current).toHaveProperty("game");
    expect(result.current).toHaveProperty("playerColor");
    expect(result.current).toHaveProperty("isConnected");
    expect(result.current).toHaveProperty("isWaiting");
    expect(result.current).toHaveProperty("isActive");
    expect(result.current).toHaveProperty("isOver");
    expect(result.current).toHaveProperty("opponentDisconnected");
    expect(result.current).toHaveProperty("gracePeriodMs");
    expect(result.current).toHaveProperty("drawOffered");
    expect(result.current).toHaveProperty("drawOfferSent");
    expect(result.current).toHaveProperty("isCheck");
    expect(result.current).toHaveProperty("error");
  });

  it("returns all expected action functions", () => {
    const { result } = renderHook(() => useOnlineGame("test-game"));

    expect(typeof result.current.makeMove).toBe("function");
    expect(typeof result.current.resign).toBe("function");
    expect(typeof result.current.offerDraw).toBe("function");
    expect(typeof result.current.acceptDraw).toBe("function");
    expect(typeof result.current.declineDraw).toBe("function");
  });

  it("isConnected comes from useSocket", () => {
    mockUseSocket.mockReturnValue({ socket: null, isConnected: false });

    const { result } = renderHook(() => useOnlineGame("test-game"));

    expect(result.current.isConnected).toBe(false);
  });

  it("isConnected reflects useSocket true state", () => {
    mockUseSocket.mockReturnValue({ socket: null, isConnected: true });

    const { result } = renderHook(() => useOnlineGame("test-game"));

    expect(result.current.isConnected).toBe(true);
  });

  it("passes gameId to useGameState", () => {
    renderHook(() => useOnlineGame("my-game-id"));

    expect(mockUseGameState).toHaveBeenCalledWith("my-game-id");
  });

  it("passes null gameId to useGameState", () => {
    renderHook(() => useOnlineGame(null));

    expect(mockUseGameState).toHaveBeenCalledWith(null);
  });

  it("offerDraw callback wires to setDrawOfferSent", () => {
    // Capture the callbacks passed to useGameActions
    let capturedOnDrawOfferSent: (() => void) | undefined;

    (mockUseGameActions as ReturnType<typeof vi.fn>).mockImplementation((onDrawOfferSent: () => void, _onDrawCleared: () => void) => {
      capturedOnDrawOfferSent = onDrawOfferSent as () => void;
      return {
        makeMove: mockMakeMove,
        resign: mockResign,
        offerDraw: mockOfferDraw,
        acceptDraw: mockAcceptDraw,
        declineDraw: mockDeclineDraw,
      };
    });

    renderHook(() => useOnlineGame("test-game"));

    // The first callback (onDrawOfferSent) should call setDrawOfferSent(true)
    expect(capturedOnDrawOfferSent).toBeDefined();
    act(() => {
      capturedOnDrawOfferSent!();
    });
    expect(mockSetDrawOfferSent).toHaveBeenCalledWith(true);
  });

  it("acceptDraw/declineDraw callback wires to setDrawOffered", () => {
    // Capture the callbacks passed to useGameActions
    let capturedOnDrawCleared: (() => void) | undefined;

    (mockUseGameActions as ReturnType<typeof vi.fn>).mockImplementation((_onDrawOfferSent: () => void, onDrawCleared: () => void) => {
      capturedOnDrawCleared = onDrawCleared as () => void;
      return {
        makeMove: mockMakeMove,
        resign: mockResign,
        offerDraw: mockOfferDraw,
        acceptDraw: mockAcceptDraw,
        declineDraw: mockDeclineDraw,
      };
    });

    renderHook(() => useOnlineGame("test-game"));

    // The second callback (onDrawCleared) should call setDrawOffered(false)
    expect(capturedOnDrawCleared).toBeDefined();
    act(() => {
      capturedOnDrawCleared!();
    });
    expect(mockSetDrawOffered).toHaveBeenCalledWith(false);
  });
});
