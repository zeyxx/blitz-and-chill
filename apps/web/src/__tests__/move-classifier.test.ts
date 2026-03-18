import { describe, it, expect } from "vitest";
import {
  scoreToCP,
  computeCPLoss,
  classifyMove,
  normalizeToWhite,
  classifyAllMoves,
  moveToUCI,
} from "../lib/chess/move-classifier";
import type { PositionEval, MoveRecord } from "@blitzchill/shared";

describe("scoreToCP", () => {
  it("returns cp value directly for cp scores", () => {
    expect(scoreToCP({ type: "cp", value: 35 })).toBe(35);
    expect(scoreToCP({ type: "cp", value: -100 })).toBe(-100);
    expect(scoreToCP({ type: "cp", value: 0 })).toBe(0);
  });

  it("converts positive mate to large positive value", () => {
    const cp = scoreToCP({ type: "mate", value: 3 });
    expect(cp).toBeGreaterThan(90000);
  });

  it("converts negative mate to large negative value", () => {
    const cp = scoreToCP({ type: "mate", value: -2 });
    expect(cp).toBeLessThan(-90000);
  });

  it("closer mate has higher absolute value", () => {
    const mate1 = scoreToCP({ type: "mate", value: 1 });
    const mate5 = scoreToCP({ type: "mate", value: 5 });
    expect(mate1).toBeGreaterThan(mate5);
  });
});

describe("normalizeToWhite", () => {
  it("keeps score as-is when white to move", () => {
    const score = normalizeToWhite({ type: "cp", value: 50 }, true);
    expect(score).toEqual({ type: "cp", value: 50 });
  });

  it("flips score when black to move", () => {
    const score = normalizeToWhite({ type: "cp", value: 50 }, false);
    expect(score).toEqual({ type: "cp", value: -50 });
  });

  it("flips mate score for black", () => {
    const score = normalizeToWhite({ type: "mate", value: 3 }, false);
    expect(score).toEqual({ type: "mate", value: -3 });
  });
});

describe("computeCPLoss", () => {
  it("returns 0 when eval stays the same for white", () => {
    const loss = computeCPLoss(
      { type: "cp", value: 50 },
      { type: "cp", value: 50 },
      true
    );
    expect(loss).toBe(0);
  });

  it("computes loss when white's advantage drops", () => {
    const loss = computeCPLoss(
      { type: "cp", value: 100 },
      { type: "cp", value: 50 },
      true
    );
    expect(loss).toBe(50);
  });

  it("returns 0 when white improves position", () => {
    const loss = computeCPLoss(
      { type: "cp", value: 50 },
      { type: "cp", value: 100 },
      true
    );
    expect(loss).toBe(0);
  });

  it("computes loss for black correctly", () => {
    // Before: -100 (black is better), after: -50 (black less better) → black lost 50cp
    const loss = computeCPLoss(
      { type: "cp", value: -100 },
      { type: "cp", value: -50 },
      false
    );
    expect(loss).toBe(50);
  });

  it("handles mate to cp transition", () => {
    // White had mate, now only +200 — significant loss
    const loss = computeCPLoss(
      { type: "mate", value: 3 },
      { type: "cp", value: 200 },
      true
    );
    expect(loss).toBeGreaterThan(200);
  });
});

describe("classifyMove", () => {
  it("classifies brilliant (0 cp, not top engine)", () => {
    expect(classifyMove(0, false)).toBe("brilliant");
  });

  it("classifies best (0 cp, top engine)", () => {
    expect(classifyMove(0, true)).toBe("best");
  });

  it("classifies excellent (<=10 cp)", () => {
    expect(classifyMove(5, false)).toBe("excellent");
    expect(classifyMove(10, false)).toBe("excellent");
  });

  it("classifies good (<=30 cp)", () => {
    expect(classifyMove(15, false)).toBe("good");
    expect(classifyMove(30, false)).toBe("good");
  });

  it("classifies inaccuracy (30-80 cp)", () => {
    expect(classifyMove(31, false)).toBe("inaccuracy");
    expect(classifyMove(80, false)).toBe("inaccuracy");
  });

  it("classifies mistake (80-200 cp)", () => {
    expect(classifyMove(81, false)).toBe("mistake");
    expect(classifyMove(200, false)).toBe("mistake");
  });

  it("classifies blunder (>200 cp)", () => {
    expect(classifyMove(201, false)).toBe("blunder");
    expect(classifyMove(500, false)).toBe("blunder");
  });
});

describe("moveToUCI", () => {
  it("converts a regular move", () => {
    const move = { moveNumber: 1, san: "e4", from: "e2", to: "e4", fen: "", timeSpentMs: 0, timestamp: 0 };
    expect(moveToUCI(move)).toBe("e2e4");
  });

  it("converts a promotion move", () => {
    const move = { moveNumber: 1, san: "e8=Q", from: "e7", to: "e8", fen: "", timeSpentMs: 0, timestamp: 0 };
    expect(moveToUCI(move)).toBe("e7e8q");
  });

  it("handles knight promotion", () => {
    const move = { moveNumber: 1, san: "a1=N+", from: "a2", to: "a1", fen: "", timeSpentMs: 0, timestamp: 0 };
    expect(moveToUCI(move)).toBe("a2a1n");
  });

  it("handles regular move without promotion", () => {
    const move = { moveNumber: 1, san: "Nf3", from: "g1", to: "f3", fen: "", timeSpentMs: 0, timestamp: 0 };
    expect(moveToUCI(move)).toBe("g1f3");
  });
});

describe("classifyAllMoves", () => {
  it("classifies a move as 'best' when it matches engine top choice", () => {
    const moves: MoveRecord[] = [
      { moveNumber: 1, san: "e4", from: "e2", to: "e4", fen: "fen1", timeSpentMs: 100, timestamp: 0 },
    ];

    const evals: PositionEval[] = [
      {
        fen: "start", moveIndex: -1, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: 20 }, moves: ["e2e4"] }],
      },
      {
        fen: "fen1", moveIndex: 0, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: -20 }, moves: ["e7e5"] }],
      },
    ];

    const analyses = classifyAllMoves(moves, evals);
    expect(analyses).toHaveLength(1);
    expect(analyses[0]!.isTopEngine).toBe(true);
    expect(analyses[0]!.classification).toBe("best");
  });

  it("classifies a move as 'brilliant' when 0 cp loss but not engine top choice", () => {
    const moves: MoveRecord[] = [
      { moveNumber: 1, san: "Nf3", from: "g1", to: "f3", fen: "fen1", timeSpentMs: 100, timestamp: 0 },
    ];

    const evals: PositionEval[] = [
      {
        fen: "start", moveIndex: -1, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: 20 }, moves: ["e2e4"] }],
      },
      {
        fen: "fen1", moveIndex: 0, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: -20 }, moves: ["e7e5"] }],
      },
    ];

    const analyses = classifyAllMoves(moves, evals);
    expect(analyses).toHaveLength(1);
    expect(analyses[0]!.isTopEngine).toBe(false);
    expect(analyses[0]!.classification).toBe("brilliant");
  });

  it("classifies a simple 2-move sequence", () => {
    const moves: MoveRecord[] = [
      { moveNumber: 1, san: "e4", from: "e2", to: "e4", fen: "fen1", timeSpentMs: 100, timestamp: 0 },
      { moveNumber: 2, san: "e5", from: "e7", to: "e5", fen: "fen2", timeSpentMs: 100, timestamp: 0 },
    ];

    const evals: PositionEval[] = [
      {
        fen: "start", moveIndex: -1, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: 20 }, moves: ["e2e4"] }],
      },
      {
        fen: "fen1", moveIndex: 0, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: -15 }, moves: ["e7e5"] }],
      },
      {
        fen: "fen2", moveIndex: 1, depth: 20,
        lines: [{ pvIndex: 1, depth: 20, score: { type: "cp", value: 20 }, moves: ["g1f3"] }],
      },
    ];

    const analyses = classifyAllMoves(moves, evals);
    expect(analyses).toHaveLength(2);
    expect(analyses[0]!.san).toBe("e4");
    expect(analyses[0]!.cpLoss).toBeGreaterThanOrEqual(0);
    expect(analyses[1]!.san).toBe("e5");
  });

  it("returns empty for missing evals", () => {
    const moves: MoveRecord[] = [
      { moveNumber: 1, san: "e4", from: "e2", to: "e4", fen: "fen1", timeSpentMs: 100, timestamp: 0 },
    ];
    const analyses = classifyAllMoves(moves, []);
    expect(analyses).toHaveLength(0);
  });
});
