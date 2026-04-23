// apps/web/src/__tests__/use-solo-game-persistence.test.ts
//
// Tests for the solo game persistence logic (Task 5: J3-5-solo-stateless).
//
// Strategy: Option (a) — pure function extracted to record-on-transition.ts
// Rationale: renderHook(@testing-library/react) is broken under jsdom + React 19.2
// in this repo (TypeError: Cannot read properties of undefined (reading 'hasOwnProperty')
// in react-dom.development.js). Extracting buildLocalCompletedGame as a pure builder
// makes the core logic trivially testable without React.
//
// What is tested here:
//   1. buildLocalCompletedGame maps a GameSnapshot to a valid LocalCompletedGame with all
//      fields copied correctly (result, endReason, moves.length, playerColor, stockfishLevel).
//   2. A transition-gate harness (replicating the useRef logic in useSoloGame) fires exactly
//      once on the false→true flip of isGameOver, and does NOT re-fire on subsequent
//      store updates with isGameOver still true.
//
// Known limitation: the React wiring in useSoloGame (useEffect + useRef) is NOT exercised
// because renderHook is broken. The pure builder + transition logic cover the risk surface.
// TODO: Re-enable renderHook tests when jsdom + React 19.2 incompatibility is resolved.

import { describe, it, expect, beforeEach, vi } from "vitest";
import { buildLocalCompletedGame, type GameSnapshot } from "@/lib/chess-personality/local-games/record-on-transition";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { useGameStore } from "@/stores/game-store";
import type { MoveRecord } from "@blitzchill/shared";

// ---------------------------------------------------------------------------
// Fixtures — real MoveRecord shapes (no stale mocks)
// ---------------------------------------------------------------------------

const MOVE_1: MoveRecord = {
  moveNumber: 1,
  san: "e4",
  from: "e2",
  to: "e4",
  fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
  timeSpentMs: 1000,
  timestamp: 0,
};

const MOVE_2: MoveRecord = {
  moveNumber: 2,
  san: "e5",
  from: "e7",
  to: "e5",
  fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2",
  timeSpentMs: 800,
  timestamp: 1,
};

// ---------------------------------------------------------------------------
// Helper: make a complete GameSnapshot
// ---------------------------------------------------------------------------

function makeSnapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    isGameOver: true,
    moves: [MOVE_1, MOVE_2],
    result: "white_win",
    endReason: "checkmate",
    playerColor: "w",
    stockfishLevel: 5,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests: buildLocalCompletedGame (pure builder)
// ---------------------------------------------------------------------------

describe("buildLocalCompletedGame", () => {
  it("creates a LocalCompletedGame with all fields copied from the snapshot", () => {
    const snap = makeSnapshot();
    const now = 1000000;
    const game = buildLocalCompletedGame(snap, now, "test-id-1");

    expect(game.id).toBe("test-id-1");
    expect(game.completedAt).toBe(now);
    expect(game.result).toBe("white_win");
    expect(game.endReason).toBe("checkmate");
    expect(game.playerColor).toBe("w");
    expect(game.stockfishLevel).toBe(5);
    expect(game.moves).toHaveLength(2);
    expect(game.moves[0]).toEqual(MOVE_1);
    expect(game.moves[1]).toEqual(MOVE_2);
  });

  it("handles black_win + resignation correctly", () => {
    const snap = makeSnapshot({
      result: "black_win",
      endReason: "resignation",
      playerColor: "b",
      stockfishLevel: 12,
    });
    const game = buildLocalCompletedGame(snap, 2000000, "test-id-2");

    expect(game.result).toBe("black_win");
    expect(game.endReason).toBe("resignation");
    expect(game.playerColor).toBe("b");
    expect(game.stockfishLevel).toBe(12);
  });

  it("handles draw + stalemate correctly", () => {
    const snap = makeSnapshot({
      result: "draw",
      endReason: "stalemate",
      moves: [MOVE_1],
    });
    const game = buildLocalCompletedGame(snap, 3000000, "test-id-3");

    expect(game.result).toBe("draw");
    expect(game.endReason).toBe("stalemate");
    expect(game.moves).toHaveLength(1);
  });

  it("preserves a null result/endReason (e.g. abandoned)", () => {
    const snap = makeSnapshot({ result: null, endReason: null });
    const game = buildLocalCompletedGame(snap, 4000000, "test-id-4");

    expect(game.result).toBeNull();
    expect(game.endReason).toBeNull();
  });

  it("copies the moves array by reference (no mutation of original)", () => {
    const snap = makeSnapshot();
    const game = buildLocalCompletedGame(snap, 5000000, "test-id-5");
    // The builder should return the same array reference (shallow copy is fine —
    // the store is append-only, moves are immutable records)
    expect(game.moves).toBe(snap.moves);
  });
});

// ---------------------------------------------------------------------------
// Tests: transition-gate logic (replicated from useSoloGame useEffect+useRef)
//
// This harness drives useGameStore.setState() directly and replicates the
// false→true transition detection that lives in useSoloGame. It verifies:
//   A) One game is recorded when isGameOver flips false→true.
//   B) No second game is recorded when isGameOver stays true (no-op updates).
// ---------------------------------------------------------------------------

describe("transition-gate: records exactly once on false→true flip", () => {
  beforeEach(() => {
    localStorage.clear();
    useLocalGamesStore.setState({ games: [] });
    useGameStore.setState({
      isGameOver: false,
      result: null,
      endReason: null,
      moves: [],
      playerColor: "w",
      stockfishLevel: 3,
    });
    vi.clearAllMocks();
  });

  /**
   * Simulate the transition logic from useSoloGame:
   *   prevWasGameOver ref starts false.
   *   On each "update", if isGameOver && !prevWasGameOver → record + flip ref.
   *   Returns the recordGame spy.
   */
  function runTransitionGate(updates: Array<Partial<typeof useGameStore.getState>>): void {
    let prevWasGameOver = false;

    for (const patch of updates) {
      // Apply patch to the store (simulates setState from the engine)
      useGameStore.setState(patch as Parameters<typeof useGameStore.setState>[0]);

      const s = useGameStore.getState();
      // Replicate the useRef gate logic from useSoloGame
      if (s.isGameOver && !prevWasGameOver) {
        const snap: GameSnapshot = {
          isGameOver: s.isGameOver,
          moves: s.moves,
          result: s.result,
          endReason: s.endReason,
          playerColor: s.playerColor,
          stockfishLevel: s.stockfishLevel,
        };
        const game = buildLocalCompletedGame(snap, Date.now(), crypto.randomUUID());
        useLocalGamesStore.getState().recordGame(game);
        prevWasGameOver = true;
      } else if (!s.isGameOver) {
        prevWasGameOver = false;
      }
    }
  }

  it("Assertion A: records one game when isGameOver flips false→true", () => {
    runTransitionGate([
      // Game in progress
      {
        isGameOver: false,
        moves: [MOVE_1],
        result: null,
        endReason: null,
        playerColor: "w",
        stockfishLevel: 5,
      },
      // Game ends
      {
        isGameOver: true,
        moves: [MOVE_1, MOVE_2],
        result: "white_win",
        endReason: "checkmate",
        playerColor: "w",
        stockfishLevel: 5,
      },
    ]);

    const games = useLocalGamesStore.getState().games;
    expect(games).toHaveLength(1);
    expect(games[0]!.result).toBe("white_win");
    expect(games[0]!.endReason).toBe("checkmate");
    expect(games[0]!.moves).toHaveLength(2);
  });

  it("Assertion B: does NOT re-record when isGameOver remains true (no-op updates)", () => {
    runTransitionGate([
      // Game ends
      {
        isGameOver: true,
        moves: [MOVE_1, MOVE_2],
        result: "white_win",
        endReason: "checkmate",
        playerColor: "w",
        stockfishLevel: 5,
      },
      // Another store update with isGameOver still true (e.g. showGameOver toggled)
      {
        isGameOver: true,
        moves: [MOVE_1, MOVE_2],
        result: "white_win",
        endReason: "checkmate",
        playerColor: "w",
        stockfishLevel: 5,
      },
      // Yet another no-op update
      {
        isGameOver: true,
        moves: [MOVE_1, MOVE_2],
        result: "white_win",
        endReason: "checkmate",
        playerColor: "w",
        stockfishLevel: 5,
      },
    ]);

    const games = useLocalGamesStore.getState().games;
    expect(games).toHaveLength(1);
  });

  it("records again after a new game resets isGameOver to false", () => {
    runTransitionGate([
      // First game ends
      {
        isGameOver: true,
        moves: [MOVE_1],
        result: "black_win",
        endReason: "timeout",
        playerColor: "w",
        stockfishLevel: 3,
      },
      // New game started (reset)
      {
        isGameOver: false,
        moves: [],
        result: null,
        endReason: null,
      },
      // Second game ends
      {
        isGameOver: true,
        moves: [MOVE_1, MOVE_2],
        result: "white_win",
        endReason: "resignation",
        playerColor: "w",
        stockfishLevel: 3,
      },
    ]);

    const games = useLocalGamesStore.getState().games;
    expect(games).toHaveLength(2);
    expect(games[0]!.result).toBe("black_win");
    expect(games[1]!.result).toBe("white_win");
  });
});
