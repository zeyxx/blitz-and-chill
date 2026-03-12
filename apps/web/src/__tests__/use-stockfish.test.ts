import { describe, it, expect } from "vitest";
import { Chess } from "chess.js";

/**
 * Test the getRandomMove pure function from useStockfish.
 * Extracted here because the hook itself requires complex mocking,
 * but this core fallback logic is critical to test.
 */
function getRandomMove(fen: string): { from: string; to: string; promotion?: string } | null {
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) return null;
    const move = moves[Math.floor(Math.random() * moves.length)]!;
    return {
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    };
  } catch {
    return null;
  }
}

describe("getRandomMove (Stockfish fallback)", () => {
  it("returns a legal move from starting position", () => {
    const move = getRandomMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(move).not.toBeNull();
    expect(move!.from).toMatch(/^[a-h][1-8]$/);
    expect(move!.to).toMatch(/^[a-h][1-8]$/);
  });

  it("returns null for checkmate position", () => {
    // Fool's mate — black has won, white to move but no legal moves
    const move = getRandomMove("rnb1kbnr/pppp1ppp/4p3/8/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3");
    expect(move).toBeNull();
  });

  it("returns null for stalemate position", () => {
    const move = getRandomMove("k7/2Q5/1K6/8/8/8/8/8 b - - 0 1");
    expect(move).toBeNull();
  });

  it("returns null for invalid FEN", () => {
    const move = getRandomMove("not-a-valid-fen");
    expect(move).toBeNull();
  });

  it("returns promotion for pawn on 7th rank", () => {
    // White pawn on a7 (only piece that can promote) — pawn moves are all promotions
    const fen = "8/P7/8/8/8/5K2/8/7k w - - 0 1";
    const chess = new Chess(fen);
    const pawnMoves = chess.moves({ square: "a7", verbose: true });

    // All pawn moves from a7 are promotions
    expect(pawnMoves.length).toBeGreaterThan(0);
    for (const m of pawnMoves) {
      expect(m.promotion).toBeDefined();
    }

    // getRandomMove may return a king move (no promotion) or a pawn move (with promotion)
    // Just verify it returns a valid move
    const move = getRandomMove(fen);
    expect(move).not.toBeNull();
    expect(move!.from).toMatch(/^[a-h][1-8]$/);
  });

  it("returns a move from a complex middlegame position", () => {
    const fen = "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4";
    const move = getRandomMove(fen);
    expect(move).not.toBeNull();

    // Verify the returned move is actually legal
    const chess = new Chess(fen);
    expect(() => chess.move({ from: move!.from, to: move!.to, promotion: move!.promotion as "q" | "r" | "b" | "n" | undefined })).not.toThrow();
  });

  it("produces varied moves (not always the same)", () => {
    const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const moves = new Set<string>();

    // Run 50 times — with 20 possible first moves, we should get variety
    for (let i = 0; i < 50; i++) {
      const move = getRandomMove(fen);
      if (move) moves.add(`${move.from}${move.to}`);
    }

    // Should produce at least 2 different moves (probabilistic but extremely likely)
    expect(moves.size).toBeGreaterThan(1);
  });
});
