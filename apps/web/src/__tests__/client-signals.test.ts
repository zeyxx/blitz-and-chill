// apps/web/src/__tests__/client-signals.test.ts
import { describe, expect, it } from "vitest";
import { computeLocalSignals } from "@/lib/chess-personality/client-signals";
import type { LocalCompletedGame } from "@/lib/chess-personality/local-games/types";
import type { MoveRecord } from "@blitzchill/shared";

/**
 * Build a MoveRecord with real shared fields.
 * moveNumber drives color parity: odd = white, even = black.
 */
function m(san: string, timeSpentMs: number, moveNumber: number): MoveRecord {
  return { moveNumber, san, from: "a1", to: "a2", fen: "", timeSpentMs, timestamp: 0 };
}

function game(partial: Partial<LocalCompletedGame> & { moves: MoveRecord[] }): LocalCompletedGame {
  return {
    id: partial.id ?? crypto.randomUUID(),
    completedAt: partial.completedAt ?? Date.now(),
    moves: partial.moves,
    result: partial.result ?? "white_win",
    endReason: partial.endReason ?? "checkmate",
    playerColor: partial.playerColor ?? "w",
    stockfishLevel: partial.stockfishLevel ?? 5,
  };
}

describe("computeLocalSignals", () => {
  it("returns a zeroed PlayerSignals with gamesAnalyzed=0 when no games", () => {
    const signals = computeLocalSignals([]);
    expect(signals.gamesAnalyzed).toBe(0);
    expect(signals.avgTimeMsPerMove).toBe(0);
    expect(signals.aggressionScore).toBe(0);
    expect(signals.resignRate).toBe(0);
  });

  it("counts only the human player's moves for timing & aggression", () => {
    // White = human. Odd moveNumbers = white, even = black.
    // Only white moves (moveNumber 1, 3) should be counted.
    const g = game({
      playerColor: "w",
      moves: [
        m("e4", 1000, 1),       // white move — human
        m("e5", 99999, 2),      // black move — Stockfish, must be ignored
        m("Nxf7", 2000, 3),     // white move — human, capture
        m("Kxf7", 99999, 4),    // black move — Stockfish, must be ignored
      ],
    });
    const signals = computeLocalSignals([g]);
    expect(signals.gamesAnalyzed).toBe(1);
    // avg of 1000 and 2000 only
    expect(signals.avgTimeMsPerMove).toBe(1500);
    // 1 of 2 human moves is a capture
    expect(signals.aggressionScore).toBeCloseTo(0.5, 5);
  });

  it("counts resign only when the human player was the resigner", () => {
    // White played, white resigned → white lost → result "black_win"
    const resigned = game({
      playerColor: "w",
      result: "black_win",
      endReason: "resignation",
      moves: [m("e4", 1000, 1), m("e5", 1000, 2)],
    });
    // White played, black resigned → white won → result "white_win"
    const opponentResigned = game({
      playerColor: "w",
      result: "white_win",
      endReason: "resignation",
      moves: [m("e4", 1000, 1), m("e5", 1000, 2)],
    });
    expect(computeLocalSignals([resigned]).resignRate).toBe(1);
    expect(computeLocalSignals([opponentResigned]).resignRate).toBe(0);
  });

  it("computes openingSpeedRatio over the first 10 human moves", () => {
    // 10 fast opening white moves (500ms) + 10 slow middlegame white moves (5000ms)
    // interleaved with black moves
    const moves: MoveRecord[] = [];
    for (let i = 0; i < 10; i++) {
      moves.push(m(`w${i}`, 500, 2 * i + 1));      // white opening moves (odd: 1,3,5,...19)
      moves.push(m(`b${i}`, 1000, 2 * i + 2));     // black moves (even: 2,4,6,...20)
    }
    for (let i = 0; i < 10; i++) {
      moves.push(m(`w${i + 10}`, 5000, 2 * (i + 10) + 1)); // white middlegame (odd: 21,23,...39)
      moves.push(m(`b${i + 10}`, 1000, 2 * (i + 10) + 2)); // black moves (even: 22,24,...40)
    }
    const g = game({ playerColor: "w", moves });
    const s = computeLocalSignals([g]);
    // avg total = (10*500 + 10*5000) / 20 = 2750
    // opening avg = 500
    // ratio = 500 / 2750 ≈ 0.1818
    expect(s.openingSpeedRatio).toBeCloseTo(500 / 2750, 3);
  });

  it("averages across multiple games", () => {
    const g1 = game({
      playerColor: "w",
      moves: [m("e4", 1000, 1), m("d5", 1000, 2)],
    });
    const g2 = game({
      playerColor: "b",
      // black = even moveNumbers. Black plays moveNumber 2.
      moves: [m("e4", 9999, 1), m("e5", 3000, 2)],
    });
    const s = computeLocalSignals([g1, g2]);
    // g1 human move (white, moveNumber 1) = 1000ms
    // g2 human move (black, moveNumber 2) = 3000ms
    // avg = 2000
    expect(s.avgTimeMsPerMove).toBe(2000);
    expect(s.gamesAnalyzed).toBe(2);
  });

  it("skips games with empty moves arrays", () => {
    const empty = game({ moves: [] });
    const real = game({
      playerColor: "w",
      moves: [m("e4", 1000, 1), m("e5", 1000, 2)],
    });
    const s = computeLocalSignals([empty, real]);
    expect(s.gamesAnalyzed).toBe(1);
  });
});
