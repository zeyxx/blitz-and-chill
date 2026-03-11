import { describe, it, expect, beforeEach } from "vitest";
import { ChessEngine } from "../lib/chess/engine";

describe("ChessEngine", () => {
  let engine: ChessEngine;

  beforeEach(() => {
    engine = new ChessEngine();
  });

  describe("constructor", () => {
    it("starts from default position", () => {
      expect(engine.fen).toBe("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    });

    it("accepts custom FEN", () => {
      const fen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
      const custom = new ChessEngine(fen);
      expect(custom.fen).toBe(fen);
      expect(custom.turn).toBe("b");
    });
  });

  describe("makeMove", () => {
    it("applies a legal move and returns MoveRecord", () => {
      const record = engine.makeMove({ from: "e2", to: "e4" });
      expect(record.san).toBe("e4");
      expect(record.from).toBe("e2");
      expect(record.to).toBe("e4");
      expect(record.moveNumber).toBe(1);
      expect(record.fen).toContain("4P3");
      expect(record.timestamp).toBeGreaterThan(0);
      expect(record.timeSpentMs).toBeGreaterThanOrEqual(0);
    });

    it("throws on illegal move", () => {
      expect(() => engine.makeMove({ from: "e2", to: "e5" })).toThrow();
    });

    it("increments move numbers correctly", () => {
      const m1 = engine.makeMove({ from: "e2", to: "e4" });
      const m2 = engine.makeMove({ from: "e7", to: "e5" });
      const m3 = engine.makeMove({ from: "g1", to: "f3" });
      expect(m1.moveNumber).toBe(1);
      expect(m2.moveNumber).toBe(2);
      expect(m3.moveNumber).toBe(3);
    });

    it("handles promotion", () => {
      const eng = new ChessEngine("8/P7/8/8/8/5K2/8/7k w - - 0 1");
      const record = eng.makeMove({ from: "a7", to: "a8", promotion: "q" });
      expect(record.san).toBe("a8=Q");
    });

    it("handles en passant", () => {
      const eng = new ChessEngine("rnbqkbnr/pppp1ppp/8/4pP2/8/8/PPPPP1PP/RNBQKBNR w KQkq e6 0 3");
      const record = eng.makeMove({ from: "f5", to: "e6" });
      expect(record.san).toBe("fxe6");
    });

    it("handles castling", () => {
      const eng = new ChessEngine("r3kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQK2R w KQkq - 0 1");
      const record = eng.makeMove({ from: "e1", to: "g1" });
      expect(record.san).toBe("O-O");
    });

    it("handles queenside castling", () => {
      const eng = new ChessEngine("r3kbnr/pppppppp/8/8/8/8/PPPPPPPP/R3KBNR w KQkq - 0 1");
      const record = eng.makeMove({ from: "e1", to: "c1" });
      expect(record.san).toBe("O-O-O");
    });
  });

  describe("undo", () => {
    it("undoes the last move", () => {
      const fenBefore = engine.fen;
      engine.makeMove({ from: "e2", to: "e4" });
      expect(engine.fen).not.toBe(fenBefore);
      expect(engine.undo()).toBe(true);
      expect(engine.fen).toBe(fenBefore);
    });

    it("returns false when no moves to undo", () => {
      expect(engine.undo()).toBe(false);
    });

    it("decrements move records", () => {
      engine.makeMove({ from: "e2", to: "e4" });
      engine.makeMove({ from: "e7", to: "e5" });
      expect(engine.getState().moves.length).toBe(2);
      engine.undo();
      expect(engine.getState().moves.length).toBe(1);
    });
  });

  describe("isLegal", () => {
    it("returns true for legal moves", () => {
      expect(engine.isLegal({ from: "e2", to: "e4" })).toBe(true);
    });

    it("returns false for illegal moves", () => {
      expect(engine.isLegal({ from: "e2", to: "e5" })).toBe(false);
    });

    it("does not mutate state", () => {
      const fenBefore = engine.fen;
      engine.isLegal({ from: "e2", to: "e4" });
      expect(engine.fen).toBe(fenBefore);
    });
  });

  describe("getLegalMovesForSquare", () => {
    it("returns legal targets for a piece", () => {
      const moves = engine.getLegalMovesForSquare("e2");
      expect(moves).toContain("e3");
      expect(moves).toContain("e4");
      expect(moves.length).toBe(2);
    });

    it("returns empty for empty square", () => {
      expect(engine.getLegalMovesForSquare("e4").length).toBe(0);
    });

    it("returns empty for opponent's piece", () => {
      expect(engine.getLegalMovesForSquare("e7").length).toBe(0);
    });

    it("returns correct knight moves", () => {
      const moves = engine.getLegalMovesForSquare("g1");
      expect(moves).toContain("f3");
      expect(moves).toContain("h3");
      expect(moves.length).toBe(2);
    });
  });

  describe("getState", () => {
    it("returns complete state for starting position", () => {
      const state = engine.getState();
      expect(state.fen).toBeTruthy();
      expect(state.turn).toBe("w");
      expect(state.moves).toEqual([]);
      expect(state.isCheck).toBe(false);
      expect(state.isGameOver).toBe(false);
      expect(state.result).toBeNull();
      expect(state.endReason).toBeNull();
      expect(state.captured).toEqual({ w: [], b: [] });
      expect(state.lastMove).toBeNull();
    });

    it("tracks last move", () => {
      engine.makeMove({ from: "e2", to: "e4" });
      const state = engine.getState();
      expect(state.lastMove).toEqual({ from: "e2", to: "e4" });
    });

    it("detects check", () => {
      // Fool's mate opening: after 1.f3 e5 2.g4, Qh4+ gives check
      const eng = new ChessEngine();
      eng.makeMove({ from: "f2", to: "f3" });
      eng.makeMove({ from: "e7", to: "e5" });
      eng.makeMove({ from: "g2", to: "g4" });
      // Before Qh4#, white is not in check
      expect(eng.getState().isCheck).toBe(false);
      // Now play Qh4# — this is actually checkmate, not just check
      // Use a different line: 1.e4 e5 2.f4 Qh4+ (check but not mate)
      const eng2 = new ChessEngine();
      eng2.makeMove({ from: "e2", to: "e4" });
      eng2.makeMove({ from: "e7", to: "e5" });
      eng2.makeMove({ from: "f2", to: "f4" });
      eng2.makeMove({ from: "d8", to: "h4" }); // Qh4+
      expect(eng2.getState().isCheck).toBe(true);
    });

    it("detects checkmate", () => {
      // Fool's mate setup
      const eng = new ChessEngine();
      eng.makeMove({ from: "f2", to: "f3" });
      eng.makeMove({ from: "e7", to: "e5" });
      eng.makeMove({ from: "g2", to: "g4" });
      eng.makeMove({ from: "d8", to: "h4" });

      const state = eng.getState();
      expect(state.isGameOver).toBe(true);
      expect(state.result).toBe("black_win");
      expect(state.endReason).toBe("checkmate");
    });

    it("detects stalemate", () => {
      const eng = new ChessEngine("k7/2Q5/1K6/8/8/8/8/8 b - - 0 1");
      const state = eng.getState();
      expect(state.isGameOver).toBe(true);
      expect(state.result).toBe("draw");
      expect(state.endReason).toBe("stalemate");
    });
  });

  describe("captured pieces", () => {
    it("tracks captures correctly", () => {
      // Italian Game with early capture
      engine.makeMove({ from: "e2", to: "e4" });
      engine.makeMove({ from: "e7", to: "e5" });
      engine.makeMove({ from: "d2", to: "d4" });
      engine.makeMove({ from: "e5", to: "d4" }); // Black pawn captures white pawn

      const state = engine.getState();
      expect(state.captured.b).toContain("p"); // Black captured a white pawn
    });

    it("returns empty captures at start", () => {
      const state = engine.getState();
      expect(state.captured.w).toEqual([]);
      expect(state.captured.b).toEqual([]);
    });
  });

  describe("reset", () => {
    it("resets to starting position", () => {
      engine.makeMove({ from: "e2", to: "e4" });
      engine.makeMove({ from: "e7", to: "e5" });
      engine.reset();

      expect(engine.fen).toBe("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
      expect(engine.turn).toBe("w");
      expect(engine.getState().moves).toEqual([]);
    });
  });

  describe("full game scenarios", () => {
    it("plays Scholar's mate (4 move checkmate)", () => {
      engine.makeMove({ from: "e2", to: "e4" });
      engine.makeMove({ from: "e7", to: "e5" });
      engine.makeMove({ from: "d1", to: "h5" });
      engine.makeMove({ from: "b8", to: "c6" });
      engine.makeMove({ from: "f1", to: "c4" });
      engine.makeMove({ from: "g8", to: "f6" });
      engine.makeMove({ from: "h5", to: "f7" });

      const state = engine.getState();
      expect(state.isGameOver).toBe(true);
      expect(state.result).toBe("white_win");
      expect(state.endReason).toBe("checkmate");
      expect(state.moves.length).toBe(7);
    });

    it("plays Fool's mate (2 move checkmate)", () => {
      engine.makeMove({ from: "f2", to: "f3" });
      engine.makeMove({ from: "e7", to: "e5" });
      engine.makeMove({ from: "g2", to: "g4" });
      engine.makeMove({ from: "d8", to: "h4" });

      const state = engine.getState();
      expect(state.isGameOver).toBe(true);
      expect(state.result).toBe("black_win");
      expect(state.endReason).toBe("checkmate");
      expect(state.moves.length).toBe(4);
    });
  });
});
