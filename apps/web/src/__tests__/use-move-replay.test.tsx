import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { createChessInstance } from "@blitzchill/shared";
import type { MoveRecord } from "@blitzchill/shared";
import { useMoveReplay } from "@/hooks/useMoveReplay";

/**
 * Build a real MoveRecord[] by playing SANs through the same chess engine the
 * app uses, recording each half-move exactly as the game pipeline does.
 * chess.js is the legality oracle — an illegal SAN throws here and fails setup.
 */
function buildMoves(sans: string[]): { moves: MoveRecord[]; finalFen: string } {
  const chess = createChessInstance();
  const moves: MoveRecord[] = [];
  sans.forEach((san, i) => {
    const mv = chess.move(san);
    moves.push({
      moveNumber: i + 1,
      san: mv.san,
      from: mv.from,
      to: mv.to,
      fen: chess.fen(),
      timeSpentMs: 0,
      timestamp: 0,
    });
  });
  return { moves, finalFen: chess.fen() };
}

describe("useMoveReplay", () => {
  it("replays through a pawn under-promotion to the correct final FEN", () => {
    // Legal promotion race ending in an UNDER-promotion to a knight, so the
    // result is wrong both if chess.js throws on a missing promotion piece
    // (replayFen === null) AND if it silently defaults to a queen.
    const { moves, finalFen } = buildMoves([
      "h4", "a5", "h5", "a4", "h6", "a3", "hxg7", "axb2", "gxh8=N",
    ]);

    const { result } = renderHook(() => useMoveReplay(moves));

    // goToPreviousMove from null jumps to the last move (index moves.length - 1).
    act(() => {
      result.current.goToPreviousMove();
    });

    expect(result.current.replayIndex).toBe(moves.length - 1);
    // finalFen has a knight on h8; old code (no promotion piece) yields either
    // null (chess.js throws) or a defaulted queen — both !== finalFen.
    expect(result.current.replayFen).toBe(finalFen);
  });

  it("replays a normal opening to the correct FEN", () => {
    const { moves, finalFen } = buildMoves(["e4", "e5", "Nf3", "Nc6"]);
    const { result } = renderHook(() => useMoveReplay(moves));
    act(() => {
      result.current.goToPreviousMove();
    });
    expect(result.current.replayFen).toBe(finalFen);
  });
});
