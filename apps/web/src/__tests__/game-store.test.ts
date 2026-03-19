import { describe, it, expect, beforeEach } from "vitest";
import { useGameStore } from "../stores/game-store";

describe("game-store", () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useGameStore.getState().resetGame();
    useGameStore.setState({
      mode: "solo",
      stockfishLevel: 3,
      playerColor: "w",
      boardOrientation: "white",
    });
  });

  describe("initial state", () => {
    it("starts with correct defaults", () => {
      const state = useGameStore.getState();
      expect(state.mode).toBe("solo");
      expect(state.stockfishLevel).toBe(3);
      expect(state.playerColor).toBe("w");
      expect(state.fen).toContain("rnbqkbnr");
      expect(state.turn).toBe("w");
      expect(state.isCheck).toBe(false);
      expect(state.isGameOver).toBe(false);
      expect(state.result).toBeNull();
      expect(state.endReason).toBeNull();
      expect(state.moves).toEqual([]);
      expect(state.captured).toEqual({ w: [], b: [] });
      expect(state.boardOrientation).toBe("white");
      expect(state.isThinking).toBe(false);
      expect(state.showGameOver).toBe(false);
      expect(state.selectedSquare).toBeNull();
      expect(state.lastMove).toBeNull();
    });
  });

  describe("setMode", () => {
    it("updates game mode", () => {
      useGameStore.getState().setMode("local");
      expect(useGameStore.getState().mode).toBe("local");
    });
  });

  describe("setStockfishLevel", () => {
    it("updates difficulty level", () => {
      useGameStore.getState().setStockfishLevel(7);
      expect(useGameStore.getState().stockfishLevel).toBe(7);
    });
  });

  describe("setPlayerColor", () => {
    it("updates color and board orientation", () => {
      useGameStore.getState().setPlayerColor("b");
      const state = useGameStore.getState();
      expect(state.playerColor).toBe("b");
      expect(state.boardOrientation).toBe("black");
    });

    it("sets white orientation for white", () => {
      useGameStore.getState().setPlayerColor("b");
      useGameStore.getState().setPlayerColor("w");
      expect(useGameStore.getState().boardOrientation).toBe("white");
    });
  });

  describe("updateFromEngine", () => {
    it("updates all board state fields", () => {
      useGameStore.getState().updateFromEngine({
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
        turn: "b",
        isCheck: false,
        isGameOver: false,
        result: null,
        endReason: null,
        moves: [
          {
            moveNumber: 1,
            san: "e4",
            from: "e2",
            to: "e4",
            fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
            timeSpentMs: 100,
            timestamp: Date.now(),
          },
        ],
        captured: { w: [], b: [] },
        lastMove: { from: "e2", to: "e4" },
      });

      const state = useGameStore.getState();
      expect(state.turn).toBe("b");
      expect(state.moves.length).toBe(1);
      expect(state.lastMove).toEqual({ from: "e2", to: "e4" });
    });

    it("sets showGameOver when game is over", () => {
      useGameStore.getState().updateFromEngine({
        fen: "some-fen",
        turn: "w",
        isCheck: true,
        isGameOver: true,
        result: "black_win",
        endReason: "checkmate",
        moves: [],
        captured: { w: [], b: [] },
        lastMove: null,
      });

      expect(useGameStore.getState().showGameOver).toBe(true);
      expect(useGameStore.getState().isGameOver).toBe(true);
      expect(useGameStore.getState().result).toBe("black_win");
    });

    it("does not re-flip showGameOver after user dismisses dialog", () => {
      // Game ends → showGameOver = true
      useGameStore.getState().updateFromEngine({
        fen: "some-fen",
        turn: "w",
        isCheck: true,
        isGameOver: true,
        result: "black_win",
        endReason: "checkmate",
        moves: [],
        captured: { w: [], b: [] },
        lastMove: null,
      });
      expect(useGameStore.getState().showGameOver).toBe(true);

      // User closes dialog
      useGameStore.getState().setShowGameOver(false);
      expect(useGameStore.getState().showGameOver).toBe(false);

      // Subsequent updateFromEngine calls (same game-over state) must NOT re-flip
      useGameStore.getState().updateFromEngine({
        fen: "some-fen",
        turn: "w",
        isCheck: true,
        isGameOver: true,
        result: "black_win",
        endReason: "checkmate",
        moves: [],
        captured: { w: [], b: [] },
        lastMove: null,
      });
      expect(useGameStore.getState().showGameOver).toBe(false);
    });
  });

  describe("setThinking", () => {
    it("toggles thinking state", () => {
      useGameStore.getState().setThinking(true);
      expect(useGameStore.getState().isThinking).toBe(true);
      useGameStore.getState().setThinking(false);
      expect(useGameStore.getState().isThinking).toBe(false);
    });
  });

  describe("setSelectedSquare", () => {
    it("sets and clears selected square", () => {
      useGameStore.getState().setSelectedSquare("e2");
      expect(useGameStore.getState().selectedSquare).toBe("e2");
      useGameStore.getState().setSelectedSquare(null);
      expect(useGameStore.getState().selectedSquare).toBeNull();
    });
  });

  describe("setBoardOrientation", () => {
    it("sets board orientation", () => {
      useGameStore.getState().setBoardOrientation("black");
      expect(useGameStore.getState().boardOrientation).toBe("black");
    });
  });

  describe("resetGame", () => {
    it("resets all game state", () => {
      // Modify some state
      useGameStore.getState().setThinking(true);
      useGameStore.getState().setSelectedSquare("e4");
      useGameStore.getState().setShowGameOver(true);

      // Reset
      useGameStore.getState().resetGame();

      const state = useGameStore.getState();
      expect(state.isThinking).toBe(false);
      expect(state.selectedSquare).toBeNull();
      expect(state.showGameOver).toBe(false);
      expect(state.moves).toEqual([]);
      expect(state.isGameOver).toBe(false);
      expect(state.result).toBeNull();
    });

    it("does not reset config (mode, level, color)", () => {
      useGameStore.getState().setMode("local");
      useGameStore.getState().setStockfishLevel(8);
      useGameStore.getState().resetGame();

      const state = useGameStore.getState();
      expect(state.mode).toBe("local");
      expect(state.stockfishLevel).toBe(8);
    });
  });
});
