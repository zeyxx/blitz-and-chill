import { Chess } from "chess.js";
import type { Square } from "chess.js";
import type {
  MoveData,
  MoveRecord,
  GameResult,
  EndReason,
  PieceColor,
} from "@blitzchill/shared";

export interface CapturedPieces {
  w: string[]; // pieces captured BY white (black's lost pieces)
  b: string[];
}

export interface EngineState {
  fen: string;
  turn: PieceColor;
  moves: MoveRecord[];
  isCheck: boolean;
  isGameOver: boolean;
  result: GameResult | null;
  endReason: EndReason | null;
  captured: CapturedPieces;
  lastMove: { from: string; to: string } | null;
}

/**
 * Chess engine wrapper around chess.js.
 * Manages game lifecycle, move validation, and state derivation.
 */
export class ChessEngine {
  private chess: Chess;
  private moveRecords: MoveRecord[] = [];
  private gameStartTime: number;
  private initialFen: string;

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess();
    this.initialFen = this.chess.fen();
    this.gameStartTime = Date.now();
  }

  /** Apply a move. Returns the MoveRecord on success, throws on illegal move. */
  makeMove(move: MoveData): MoveRecord {
    const moveStart = Date.now();
    const result = this.chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });

    const record: MoveRecord = {
      moveNumber: this.moveRecords.length + 1,
      san: result.san,
      from: result.from,
      to: result.to,
      fen: this.chess.fen(),
      timeSpentMs: moveStart - (this.moveRecords.length > 0
        ? this.moveRecords[this.moveRecords.length - 1]!.timestamp
        : this.gameStartTime),
      timestamp: Date.now(),
    };

    this.moveRecords.push(record);
    return record;
  }

  /** Undo the last move. Returns true if successful. */
  undo(): boolean {
    const undone = this.chess.undo();
    if (undone) {
      this.moveRecords.pop();
      return true;
    }
    return false;
  }

  /** Check if a move is legal without applying it. */
  isLegal(move: MoveData): boolean {
    try {
      this.chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      this.chess.undo();
      return true;
    } catch {
      return false;
    }
  }

  /** Get a reason why a move is illegal (for user feedback). */
  getIllegalMoveReason(move: MoveData): string {
    const board = this.chess.board();
    const fromPiece = this.getSquarePiece(move.from);
    const toPiece = this.getSquarePiece(move.to);

    // No piece to move
    if (!fromPiece) return "empty_square";

    // Trying to capture own piece
    if (toPiece && fromPiece.color === toPiece.color) return "capture_own_piece";

    // Try the move and catch the specific error
    try {
      this.chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      this.chess.undo();
      return "valid"; // Should not happen
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : "";

      // Illegal move patterns based on chess.js error messages
      if (message.includes("illegal")) {
        // Check if it's a pawn direction issue
        if (fromPiece.type === "p") {
          const isWhite = fromPiece.color === "w";
          const toRank = parseInt(move.to[1] ?? "0");
          const fromRank = parseInt(move.from[1] ?? "0");
          const moveDir = toRank - fromRank;
          if ((isWhite && moveDir < 0) || (!isWhite && moveDir > 0)) {
            return "pawn_backward";
          }
          return "pawn_illegal_move";
        }

        // General illegal move
        return "illegal_move";
      }

      // Leaving king in check
      if (message.includes("check")) return "king_in_check";

      return "illegal_move";
    }
  }

  /** Helper: get piece at square. */
  private getSquarePiece(square: string): { type: string; color: "w" | "b" } | null {
    const moves = this.chess.moves({ verbose: true });
    for (const m of moves) {
      if (m.from === square) {
        return { type: m.piece, color: m.color };
      }
    }
    // Check board directly
    if (square.length < 2) return null;
    const files = "abcdefgh";
    const file = files.indexOf(square[0]!);
    const rank = 8 - parseInt(square[1]!);
    const sq = this.chess.board()[rank]?.[file];
    return sq || null;
  }

  /** Check if a move is a pawn promotion (using chess.js verbose moves). */
  isPromotion(move: MoveData): boolean {
    const moves = this.chess.moves({ square: move.from as Square, verbose: true });
    return moves.some((m) => m.to === move.to && !!m.promotion);
  }

  /** Get all legal moves for a given square. */
  getLegalMovesForSquare(square: string): string[] {
    return this.chess
      .moves({ square: square as Square, verbose: true })
      .map((m) => m.to);
  }

  /** Get full engine state for the UI. */
  getState(): EngineState {
    const status = this.getGameStatus();
    return {
      fen: this.chess.fen(),
      turn: this.chess.turn() as PieceColor,
      moves: [...this.moveRecords],
      isCheck: this.chess.isCheck(),
      isGameOver: status.isOver,
      result: status.result,
      endReason: status.endReason,
      captured: this.getCapturedPieces(),
      lastMove: this.moveRecords.length > 0
        ? {
            from: this.moveRecords[this.moveRecords.length - 1]!.from,
            to: this.moveRecords[this.moveRecords.length - 1]!.to,
          }
        : null,
    };
  }

  private getGameStatus(): {
    isOver: boolean;
    result: GameResult | null;
    endReason: EndReason | null;
  } {
    if (this.chess.isCheckmate()) {
      const loser = this.chess.turn();
      return {
        isOver: true,
        result: loser === "w" ? "black_win" : "white_win",
        endReason: "checkmate",
      };
    }
    if (this.chess.isStalemate()) {
      return { isOver: true, result: "draw", endReason: "stalemate" };
    }
    if (this.chess.isInsufficientMaterial()) {
      return { isOver: true, result: "draw", endReason: "insufficient_material" };
    }
    if (this.chess.isThreefoldRepetition()) {
      return { isOver: true, result: "draw", endReason: "threefold_repetition" };
    }
    if (this.chess.isDraw()) {
      return { isOver: true, result: "draw", endReason: "fifty_move_rule" };
    }
    return { isOver: false, result: null, endReason: null };
  }

  /**
   * Compute captured pieces by replaying the move history.
   * This correctly handles promotions (a promoted pawn is not "captured").
   */
  private getCapturedPieces(): CapturedPieces {
    const captured: CapturedPieces = { w: [], b: [] };

    // Replay moves from the initial position to detect captures
    const replay = new Chess(this.initialFen);
    for (const record of this.moveRecords) {
      const move = replay.move({ from: record.from, to: record.to, promotion: record.san.includes("=") ? record.san.slice(-1).toLowerCase() as "q" | "r" | "b" | "n" : undefined });
      if (move.captured) {
        // move.color is the side that made the capture
        if (move.color === "w") {
          captured.w.push(move.captured); // white captured a black piece
        } else {
          captured.b.push(move.captured); // black captured a white piece
        }
      }
    }

    return captured;
  }

  /** Get the raw chess.js instance (for advanced queries). */
  get instance(): Chess {
    return this.chess;
  }

  /** Get current FEN. */
  get fen(): string {
    return this.chess.fen();
  }

  /** Get current turn. */
  get turn(): PieceColor {
    return this.chess.turn() as PieceColor;
  }

  /** Reset to starting position. */
  reset(): void {
    this.chess.reset();
    this.initialFen = this.chess.fen();
    this.moveRecords = [];
    this.gameStartTime = Date.now();
  }
}
