import { describe, it, expect } from "vitest";
import {
  createChessInstance,
  isLegalMove,
  applyMove,
  getGameStatus,
  getLegalMoves,
  getCurrentTurn,
} from "../validation/chess";

describe("createChessInstance", () => {
  it("creates a default starting position", () => {
    const chess = createChessInstance();
    expect(chess.fen()).toBe("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  });

  it("creates from a custom FEN", () => {
    const fen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
    const chess = createChessInstance(fen);
    expect(chess.fen()).toBe(fen);
  });

  it("throws on invalid FEN", () => {
    expect(() => createChessInstance("invalid-fen")).toThrow();
  });
});

describe("isLegalMove", () => {
  it("returns true for legal opening moves", () => {
    const chess = createChessInstance();
    expect(isLegalMove(chess, { from: "e2", to: "e4" })).toBe(true);
    expect(isLegalMove(chess, { from: "d2", to: "d4" })).toBe(true);
    expect(isLegalMove(chess, { from: "g1", to: "f3" })).toBe(true);
  });

  it("returns false for illegal moves", () => {
    const chess = createChessInstance();
    // Can't move opponent's pieces
    expect(isLegalMove(chess, { from: "e7", to: "e5" })).toBe(false);
    // Can't move to occupied square of own color
    expect(isLegalMove(chess, { from: "e1", to: "e2" })).toBe(false);
    // Can't move knight illegally
    expect(isLegalMove(chess, { from: "g1", to: "g3" })).toBe(false);
    // Can't move from empty square
    expect(isLegalMove(chess, { from: "e4", to: "e5" })).toBe(false);
  });

  it("does not mutate the board after check", () => {
    const chess = createChessInstance();
    const fenBefore = chess.fen();
    isLegalMove(chess, { from: "e2", to: "e4" });
    expect(chess.fen()).toBe(fenBefore);
  });

  it("validates promotion moves", () => {
    // Pawn on 7th rank ready to promote
    const fen = "8/P7/8/8/8/5K2/8/7k w - - 0 1";
    const chess = createChessInstance(fen);
    expect(isLegalMove(chess, { from: "a7", to: "a8", promotion: "q" })).toBe(true);
    expect(isLegalMove(chess, { from: "a7", to: "a8", promotion: "r" })).toBe(true);
    expect(isLegalMove(chess, { from: "a7", to: "a8", promotion: "n" })).toBe(true);
    expect(isLegalMove(chess, { from: "a7", to: "a8", promotion: "b" })).toBe(true);
  });

  it("rejects move into check", () => {
    // King exposed to rook attack
    const fen = "4k3/8/8/8/8/8/8/r3K3 w - - 0 1";
    const chess = createChessInstance(fen);
    // King can't stay on e-file (rook on a1 doesn't pin it, but let's test a real pin)
    // Better test: king can't move to a square attacked by opponent
    expect(isLegalMove(chess, { from: "e1", to: "d1" })).toBe(false); // d1 attacked by rook
  });
});

describe("applyMove", () => {
  it("applies a move and returns SAN + FEN", () => {
    const chess = createChessInstance();
    const result = applyMove(chess, { from: "e2", to: "e4" });
    expect(result.san).toBe("e4");
    expect(result.fen).toContain("4P3"); // e4 pawn
    expect(chess.turn()).toBe("b"); // turn switched
  });

  it("returns correct SAN for captures", () => {
    const fen = "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2";
    const chess = createChessInstance(fen);
    const result = applyMove(chess, { from: "e4", to: "d5" });
    expect(result.san).toBe("exd5");
  });

  it("returns correct SAN for castling", () => {
    const fen = "r3kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQK2R w KQkq - 0 1";
    const chess = createChessInstance(fen);
    const result = applyMove(chess, { from: "e1", to: "g1" });
    expect(result.san).toBe("O-O");
  });

  it("throws on illegal move", () => {
    const chess = createChessInstance();
    expect(() => applyMove(chess, { from: "e2", to: "e5" })).toThrow();
  });

  it("throws descriptive error on illegal move (chess.js or guard)", () => {
    const chess = createChessInstance();
    // chess.js v1.4 throws "Invalid move: ..." before our null guard fires.
    // Either way, the caller gets an error — not a silent null dereference.
    expect(() => applyMove(chess, { from: "a1", to: "a5" })).toThrow(/[Ii]nvalid|[Ii]llegal/);
  });

  it("throws on move from empty square", () => {
    const chess = createChessInstance();
    expect(() => applyMove(chess, { from: "e4", to: "e5" })).toThrow(/[Ii]nvalid|[Ii]llegal/);
  });

  it("returns correct SAN for promotion", () => {
    const fen = "8/P7/8/8/8/5K2/8/7k w - - 0 1";
    const chess = createChessInstance(fen);
    const result = applyMove(chess, { from: "a7", to: "a8", promotion: "q" });
    expect(result.san).toBe("a8=Q");
  });
});

describe("getGameStatus", () => {
  it("returns not over for starting position", () => {
    const chess = createChessInstance();
    const status = getGameStatus(chess);
    expect(status.isOver).toBe(false);
    expect(status.result).toBeNull();
    expect(status.endReason).toBeNull();
  });

  it("detects checkmate (Scholar's mate)", () => {
    // Scholar's mate: 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6 4.Qxf7#
    const chess = createChessInstance();
    applyMove(chess, { from: "e2", to: "e4" });
    applyMove(chess, { from: "e7", to: "e5" });
    applyMove(chess, { from: "d1", to: "h5" });
    applyMove(chess, { from: "b8", to: "c6" });
    applyMove(chess, { from: "f1", to: "c4" });
    applyMove(chess, { from: "g8", to: "f6" });
    applyMove(chess, { from: "h5", to: "f7" });

    const status = getGameStatus(chess);
    expect(status.isOver).toBe(true);
    expect(status.result).toBe("white_win");
    expect(status.endReason).toBe("checkmate");
  });

  it("detects stalemate", () => {
    // Black king in corner, queen covers all escape squares, not in check
    const fen = "k7/2Q5/1K6/8/8/8/8/8 b - - 0 1";
    const chess = createChessInstance(fen);
    const status = getGameStatus(chess);
    expect(status.isOver).toBe(true);
    expect(status.result).toBe("draw");
    expect(status.endReason).toBe("stalemate");
  });

  it("detects insufficient material (K vs K)", () => {
    const fen = "4k3/8/8/8/8/8/8/4K3 w - - 0 1";
    const chess = createChessInstance(fen);
    const status = getGameStatus(chess);
    expect(status.isOver).toBe(true);
    expect(status.result).toBe("draw");
    expect(status.endReason).toBe("insufficient_material");
  });

  it("detects insufficient material (K+B vs K)", () => {
    const fen = "4k3/8/8/8/8/8/8/4KB2 w - - 0 1";
    const chess = createChessInstance(fen);
    const status = getGameStatus(chess);
    expect(status.isOver).toBe(true);
    expect(status.result).toBe("draw");
    expect(status.endReason).toBe("insufficient_material");
  });

  it("does not flag K+R vs K as insufficient", () => {
    const fen = "4k3/8/8/8/8/8/8/4KR2 w - - 0 1";
    const chess = createChessInstance(fen);
    const status = getGameStatus(chess);
    expect(status.isOver).toBe(false);
  });

  it("detects checkmate for black winning", () => {
    // Back rank mate: rook on a1 checks king on g1, pawns f2/g2/h2 block escape
    const fen = "4k3/8/8/8/8/8/5PPP/r5K1 w - - 0 1";
    const chess = createChessInstance(fen);
    const status = getGameStatus(chess);
    expect(status.isOver).toBe(true);
    expect(status.result).toBe("black_win");
    expect(status.endReason).toBe("checkmate");
  });
});

describe("getLegalMoves", () => {
  it("returns 20 moves from starting position", () => {
    const chess = createChessInstance();
    const moves = getLegalMoves(chess);
    expect(moves.length).toBe(20); // 16 pawn + 4 knight
  });

  it("returns correct move format", () => {
    const chess = createChessInstance();
    const moves = getLegalMoves(chess);
    for (const move of moves) {
      expect(move.from).toMatch(/^[a-h][1-8]$/);
      expect(move.to).toMatch(/^[a-h][1-8]$/);
    }
  });

  it("returns 0 moves in checkmate", () => {
    const fen = "4k3/8/8/8/8/8/5PPP/r5K1 w - - 0 1";
    const chess = createChessInstance(fen);
    const moves = getLegalMoves(chess);
    expect(moves.length).toBe(0);
  });

  it("includes promotion field when pawn reaches last rank", () => {
    const fen = "8/P7/8/8/8/5K2/8/7k w - - 0 1";
    const chess = createChessInstance(fen);
    const moves = getLegalMoves(chess);
    const promoMoves = moves.filter((m) => m.from === "a7" && m.to === "a8");
    expect(promoMoves.length).toBe(4); // q, r, b, n
    expect(promoMoves.map((m) => m.promotion).sort()).toEqual(["b", "n", "q", "r"]);
  });
});

describe("getCurrentTurn", () => {
  it("returns 'w' at start", () => {
    const chess = createChessInstance();
    expect(getCurrentTurn(chess)).toBe("w");
  });

  it("returns 'b' after white moves", () => {
    const chess = createChessInstance();
    applyMove(chess, { from: "e2", to: "e4" });
    expect(getCurrentTurn(chess)).toBe("b");
  });
});
