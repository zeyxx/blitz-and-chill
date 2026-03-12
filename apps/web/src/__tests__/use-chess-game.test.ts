import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useChessGame } from "../hooks/useChessGame";
import { useGameStore } from "../stores/game-store";

describe("useChessGame", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    useGameStore.setState({
      mode: "solo",
      stockfishLevel: 3,
      playerColor: "w",
      boardOrientation: "white",
    });
  });

  describe("makeMove", () => {
    it("returns true for a legal move", () => {
      const { result } = renderHook(() => useChessGame());
      let success: boolean;
      act(() => {
        success = result.current.makeMove({ from: "e2", to: "e4" });
      });
      expect(success!).toBe(true);
    });

    it("returns false for an illegal move", () => {
      const { result } = renderHook(() => useChessGame());
      let success: boolean;
      act(() => {
        success = result.current.makeMove({ from: "e2", to: "e5" });
      });
      expect(success!).toBe(false);
    });

    it("syncs state to store after successful move", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.makeMove({ from: "e2", to: "e4" });
      });

      const store = useGameStore.getState();
      expect(store.turn).toBe("b");
      expect(store.fen).toContain("4P3");
      expect(store.moves.length).toBe(1);
      expect(store.lastMove).toEqual({ from: "e2", to: "e4" });
    });

    it("does not update store on failed move", () => {
      const { result } = renderHook(() => useChessGame());
      const fenBefore = useGameStore.getState().fen;

      act(() => {
        result.current.makeMove({ from: "e2", to: "e5" });
      });

      expect(useGameStore.getState().fen).toBe(fenBefore);
      expect(useGameStore.getState().moves.length).toBe(0);
    });

    it("handles promotion moves", () => {
      const { result } = renderHook(() => useChessGame());

      // Start from a position where promotion is possible
      act(() => {
        result.current.newGame("8/P7/8/8/8/5K2/8/7k w - - 0 1");
      });
      act(() => {
        result.current.makeMove({ from: "a7", to: "a8", promotion: "q" });
      });

      const store = useGameStore.getState();
      expect(store.moves.length).toBe(1);
      expect(store.moves[0]!.san).toBe("a8=Q");
    });
  });

  describe("undo", () => {
    it("returns true and reverts after a move", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.makeMove({ from: "e2", to: "e4" });
      });
      expect(useGameStore.getState().moves.length).toBe(1);

      let undone: boolean;
      act(() => {
        undone = result.current.undo();
      });
      expect(undone!).toBe(true);
      expect(useGameStore.getState().moves.length).toBe(0);
      expect(useGameStore.getState().turn).toBe("w");
    });

    it("returns false when no moves to undo", () => {
      const { result } = renderHook(() => useChessGame());
      let undone: boolean;
      act(() => {
        undone = result.current.undo();
      });
      expect(undone!).toBe(false);
    });
  });

  describe("getLegalMovesForSquare", () => {
    it("returns legal targets for a piece", () => {
      const { result } = renderHook(() => useChessGame());
      const moves = result.current.getLegalMovesForSquare("e2");
      expect(moves).toContain("e3");
      expect(moves).toContain("e4");
      expect(moves.length).toBe(2);
    });

    it("returns empty array for empty square", () => {
      const { result } = renderHook(() => useChessGame());
      expect(result.current.getLegalMovesForSquare("e4")).toEqual([]);
    });

    it("returns empty array for opponent piece", () => {
      const { result } = renderHook(() => useChessGame());
      expect(result.current.getLegalMovesForSquare("e7")).toEqual([]);
    });
  });

  describe("isLegal", () => {
    it("returns true for legal moves", () => {
      const { result } = renderHook(() => useChessGame());
      expect(result.current.isLegal({ from: "e2", to: "e4" })).toBe(true);
    });

    it("returns false for illegal moves", () => {
      const { result } = renderHook(() => useChessGame());
      expect(result.current.isLegal({ from: "e2", to: "e5" })).toBe(false);
    });
  });

  describe("isPromotion", () => {
    it("returns true for pawn reaching 8th rank", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.newGame("8/P7/8/8/8/5K2/8/7k w - - 0 1");
      });
      expect(result.current.isPromotion({ from: "a7", to: "a8" })).toBe(true);
    });

    it("returns false for normal pawn moves", () => {
      const { result } = renderHook(() => useChessGame());
      expect(result.current.isPromotion({ from: "e2", to: "e4" })).toBe(false);
    });
  });

  describe("newGame", () => {
    it("resets engine and store state", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.makeMove({ from: "e2", to: "e4" });
        result.current.makeMove({ from: "e7", to: "e5" });
      });
      expect(useGameStore.getState().moves.length).toBe(2);

      act(() => {
        result.current.newGame();
      });

      const store = useGameStore.getState();
      expect(store.moves.length).toBe(0);
      expect(store.turn).toBe("w");
      expect(store.fen).toContain("rnbqkbnr");
    });

    it("accepts a custom FEN", () => {
      const { result } = renderHook(() => useChessGame());
      const customFen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
      act(() => {
        result.current.newGame(customFen);
      });

      const store = useGameStore.getState();
      expect(store.fen).toBe(customFen);
      expect(store.turn).toBe("b");
    });
  });

  describe("endGame", () => {
    it("sets game over with white losing by resignation", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.endGame("w", "resignation");
      });

      const store = useGameStore.getState();
      expect(store.isGameOver).toBe(true);
      expect(store.result).toBe("black_win");
      expect(store.endReason).toBe("resignation");
    });

    it("sets game over with black losing by timeout", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.endGame("b", "timeout");
      });

      const store = useGameStore.getState();
      expect(store.isGameOver).toBe(true);
      expect(store.result).toBe("white_win");
      expect(store.endReason).toBe("timeout");
    });

    it("sets game over with abandoned game", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.endGame("w", "abandoned");
      });

      const store = useGameStore.getState();
      expect(store.isGameOver).toBe(true);
      expect(store.result).toBe("black_win");
      expect(store.endReason).toBe("abandoned");
    });

    it("triggers showGameOver", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.endGame("w", "resignation");
      });

      expect(useGameStore.getState().showGameOver).toBe(true);
    });
  });

  describe("game flow integration", () => {
    it("detects checkmate through normal play (Fool's mate)", () => {
      const { result } = renderHook(() => useChessGame());
      act(() => {
        result.current.makeMove({ from: "f2", to: "f3" });
        result.current.makeMove({ from: "e7", to: "e5" });
        result.current.makeMove({ from: "g2", to: "g4" });
        result.current.makeMove({ from: "d8", to: "h4" }); // Qh4#
      });

      const store = useGameStore.getState();
      expect(store.isGameOver).toBe(true);
      expect(store.result).toBe("black_win");
      expect(store.endReason).toBe("checkmate");
      expect(store.moves.length).toBe(4);
    });
  });
});
