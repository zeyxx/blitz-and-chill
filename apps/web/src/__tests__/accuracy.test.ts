import { describe, it, expect } from "vitest";
import { computeAccuracy } from "@/lib/chess/move-classifier";
import type { MoveAnalysis } from "@blitzchill/shared";

function makeMoveAnalysis(moveIndex: number, cpLoss: number): MoveAnalysis {
  return {
    moveIndex,
    san: "e4",
    evalBefore: { type: "cp", value: 50 },
    evalAfter: { type: "cp", value: 50 - cpLoss },
    cpLoss,
    classification: cpLoss === 0 ? "best" : cpLoss <= 30 ? "good" : "blunder",
    bestMove: "e2e4",
    isTopEngine: cpLoss === 0,
  };
}

describe("computeAccuracy", () => {
  it("returns ~100% for a perfect game (0 cpLoss)", () => {
    const analyses = [
      makeMoveAnalysis(0, 0),
      makeMoveAnalysis(1, 0),
      makeMoveAnalysis(2, 0),
      makeMoveAnalysis(3, 0),
    ];
    const result = computeAccuracy(analyses);
    expect(result.white).toBeCloseTo(100, 0);
    expect(result.black).toBeCloseTo(100, 0);
  });

  it("returns low accuracy for high cpLoss", () => {
    const analyses = [
      makeMoveAnalysis(0, 300),
      makeMoveAnalysis(1, 300),
    ];
    const result = computeAccuracy(analyses);
    expect(result.white).toBeLessThan(20);
    expect(result.black).toBeLessThan(20);
  });

  it("splits accuracy by player correctly", () => {
    const analyses = [
      makeMoveAnalysis(0, 0),   // white perfect
      makeMoveAnalysis(1, 200), // black bad
      makeMoveAnalysis(2, 0),   // white perfect
      makeMoveAnalysis(3, 200), // black bad
    ];
    const result = computeAccuracy(analyses);
    expect(result.white).toBeGreaterThan(90);
    expect(result.black).toBeLessThan(30);
  });

  it("handles empty analyses", () => {
    const result = computeAccuracy([]);
    expect(result.white).toBeCloseTo(100, 0);
    expect(result.black).toBeCloseTo(100, 0);
  });

  it("returns values between 0 and 100", () => {
    const analyses = [makeMoveAnalysis(0, 50)];
    const result = computeAccuracy(analyses);
    expect(result.white).toBeGreaterThanOrEqual(0);
    expect(result.white).toBeLessThanOrEqual(100);
    expect(result.black).toBeGreaterThanOrEqual(0);
    expect(result.black).toBeLessThanOrEqual(100);
  });

  it("handles moderate cpLoss (typical game)", () => {
    const analyses = [
      makeMoveAnalysis(0, 15),  // white decent
      makeMoveAnalysis(1, 25),  // black decent
      makeMoveAnalysis(2, 10),  // white good
      makeMoveAnalysis(3, 40),  // black meh
    ];
    const result = computeAccuracy(analyses);
    // ACPL white = 12.5, ACPL black = 32.5
    expect(result.white).toBeGreaterThan(50);
    expect(result.white).toBeLessThan(100);
    expect(result.black).toBeGreaterThan(20);
    expect(result.black).toBeLessThan(80);
  });
});
