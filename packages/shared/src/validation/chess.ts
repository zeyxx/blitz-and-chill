import { Chess } from "chess.js";
import type { MoveData, GameStatus, GameResult, EndReason, PieceColor } from "../types/game";

/**
 * Create a new Chess instance from a FEN string.
 * Uses chess.js — the same library on client and server (meta-pattern).
 */
export function createChessInstance(fen?: string): Chess {
  return fen ? new Chess(fen) : new Chess();
}

/**
 * Check if a move is legal in the current position.
 */
export function isLegalMove(chess: Chess, move: MoveData): boolean {
  try {
    // chess.js v1.4: .move() throws on illegal moves
    const result = chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
    // Undo it — we only wanted to check legality
    chess.undo();
    return result !== null;
  } catch {
    return false;
  }
}

/**
 * Apply a move and return the SAN notation.
 * @throws {Error} if the move is illegal — callers must validate first via isLegalMove().
 */
export function applyMove(
  chess: Chess,
  move: MoveData
): { san: string; fen: string } {
  const result = chess.move({
    from: move.from,
    to: move.to,
    promotion: move.promotion,
  });
  if (!result) {
    throw new Error(`Illegal move: ${move.from}${move.to}${move.promotion ?? ""}`);
  }
  return { san: result.san, fen: chess.fen() };
}

/**
 * Determine the game status from the chess.js instance.
 */
export function getGameStatus(chess: Chess): {
  isOver: boolean;
  result: GameResult | null;
  endReason: EndReason | null;
} {
  if (chess.isCheckmate()) {
    // The player whose turn it is has been checkmated
    const loser = chess.turn(); // "w" or "b"
    return {
      isOver: true,
      result: loser === "w" ? "black_win" : "white_win",
      endReason: "checkmate",
    };
  }

  if (chess.isStalemate()) {
    return { isOver: true, result: "draw", endReason: "stalemate" };
  }

  if (chess.isInsufficientMaterial()) {
    return { isOver: true, result: "draw", endReason: "insufficient_material" };
  }

  if (chess.isThreefoldRepetition()) {
    return { isOver: true, result: "draw", endReason: "threefold_repetition" };
  }

  if (chess.isDraw()) {
    // 50-move rule or other draw conditions
    return { isOver: true, result: "draw", endReason: "fifty_move_rule" };
  }

  return { isOver: false, result: null, endReason: null };
}

/**
 * Get all legal moves for the current position.
 * Returns moves in UCI format for the board UI.
 */
export function getLegalMoves(chess: Chess): MoveData[] {
  return chess.moves({ verbose: true }).map((m) => ({
    from: m.from,
    to: m.to,
    promotion: m.promotion as MoveData["promotion"],
  }));
}

/**
 * Get the current turn color.
 */
export function getCurrentTurn(chess: Chess): PieceColor {
  return chess.turn() as PieceColor;
}
