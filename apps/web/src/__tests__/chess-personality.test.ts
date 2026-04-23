import { describe, it, expect } from "vitest";
import { computeSignals } from "../lib/chess-personality/signals";
import { classify } from "../lib/chess-personality/classifier";
import type { GameForPersonality } from "../lib/chess-personality/signals";
import type { PlayerSignals } from "@blitzchill/shared";

// --- Helpers ---

function game(overrides: Partial<GameForPersonality> = {}): GameForPersonality {
  return {
    result: "1-0",
    endReason: "checkmate",
    whiteId: "user",
    blackId: "opp",
    moves: [
      { san: "e4", timeMs: 5000 },
      { san: "e5", timeMs: 4000 },
    ],
    ...overrides,
  };
}

/**
 * Signals that fall through every rule to the 'anarchiste' fallback.
 *
 * Normalised values:
 *   t = (15000-2000)/38000 = 0.342  — between fast (0.28) and slow (0.65)
 *   v = 1000/20000         = 0.05   — low variance
 *   a = 0.15/0.4           = 0.375  — between low (0.28) and high (0.60)
 *   g = (30-15)/55         = 0.273  — short games
 *   openingSpeedRatio      = 0.90   — above theoricien threshold (0.65)
 *   resignRate             = 0.20   — above combattant threshold (0.08)
 */
function anarchisteSignals(overrides: Partial<PlayerSignals> = {}): PlayerSignals {
  return {
    avgTimeMsPerMove: 15000,
    timeVarianceMs: 1000,
    aggressionScore: 0.15,
    resignRate: 0.20,
    avgGameLength: 30,
    openingSpeedRatio: 0.90,
    gamesAnalyzed: 10,
    ...overrides,
  };
}

// ============================================================
// computeSignals
// ============================================================

describe("computeSignals", () => {
  describe("filtering", () => {
    it("returns zero signals for an empty game list", () => {
      const s = computeSignals([], "user");
      expect(s.gamesAnalyzed).toBe(0);
      expect(s.avgTimeMsPerMove).toBe(0);
      expect(s.aggressionScore).toBe(0);
    });

    it("skips games with null moves", () => {
      expect(computeSignals([game({ moves: null })], "user").gamesAnalyzed).toBe(0);
    });

    it("skips games with empty moves array", () => {
      expect(computeSignals([game({ moves: [] })], "user").gamesAnalyzed).toBe(0);
    });

    it("skips games with null result", () => {
      expect(computeSignals([game({ result: null })], "user").gamesAnalyzed).toBe(0);
    });

    it("counts only valid games", () => {
      const good = game({ moves: [{ san: "e4", timeMs: 5000 }, { san: "e5", timeMs: 4000 }] });
      const bad = game({ moves: null });
      expect(computeSignals([good, bad], "user").gamesAnalyzed).toBe(1);
    });
  });

  describe("move color filtering", () => {
    it("counts only white player moves (even indices) for white", () => {
      const moves = [
        { san: "e4", timeMs: 10000 },  // white — index 0
        { san: "e5", timeMs: 500 },    // black — index 1
        { san: "Nf3", timeMs: 10000 }, // white — index 2
        { san: "Nc6", timeMs: 500 },   // black — index 3
      ];
      const s = computeSignals([game({ moves })], "user");
      expect(s.avgTimeMsPerMove).toBe(10000);
    });

    it("counts only black player moves (odd indices) for black", () => {
      const moves = [
        { san: "e4", timeMs: 500 },    // white — index 0
        { san: "e5", timeMs: 8000 },   // black — index 1
        { san: "Nf3", timeMs: 500 },   // white — index 2
        { san: "Nc6", timeMs: 8000 },  // black — index 3
      ];
      const s = computeSignals(
        [game({ moves, whiteId: "opp", blackId: "user" })],
        "user"
      );
      expect(s.avgTimeMsPerMove).toBe(8000);
    });
  });

  describe("aggression score", () => {
    it("detects captures from 'x' in SAN notation", () => {
      // white moves: index 0 (exd5) and 2 (Bxf7) → 2 captures out of 2 = 100%
      const moves = [
        { san: "exd5", timeMs: 5000 },
        { san: "e5", timeMs: 5000 },
        { san: "Bxf7", timeMs: 5000 },
        { san: "Nc6", timeMs: 5000 },
      ];
      const s = computeSignals([game({ moves })], "user");
      expect(s.aggressionScore).toBe(1);
    });

    it("is 0 when there are no captures", () => {
      const moves = [{ san: "e4", timeMs: 5000 }, { san: "e5", timeMs: 5000 }];
      const s = computeSignals([game({ moves })], "user");
      expect(s.aggressionScore).toBe(0);
    });
  });

  describe("resign rate", () => {
    it("counts a resignation when the player lost by resigning", () => {
      const g = game({ result: "0-1", endReason: "resign", whiteId: "user" });
      expect(computeSignals([g], "user").resignRate).toBe(1);
    });

    it("does NOT count when the opponent resigned (player won)", () => {
      const g = game({ result: "1-0", endReason: "resign", whiteId: "user" });
      expect(computeSignals([g], "user").resignRate).toBe(0);
    });

    it("computes resign rate correctly across several games", () => {
      const resigned = game({ result: "0-1", endReason: "resign", whiteId: "user" });
      const checkmate = game({ result: "1-0", endReason: "checkmate", whiteId: "user" });
      const s = computeSignals([resigned, checkmate, checkmate], "user");
      expect(s.resignRate).toBeCloseTo(1 / 3);
    });
  });

  describe("avgGameLength", () => {
    it("averages total move count across games", () => {
      const g2 = game({ moves: [{ san: "e4" }, { san: "e5" }] });
      const g4 = game({
        moves: [{ san: "e4" }, { san: "e5" }, { san: "Nf3" }, { san: "Nc6" }],
      });
      expect(computeSignals([g2, g4], "user").avgGameLength).toBe(3);
    });
  });

  describe("opening speed ratio", () => {
    it("is 1 when pace is uniform throughout the game", () => {
      // 20 moves, all at 5000ms — opening pace = overall pace
      const moves = Array.from({ length: 20 }, (_, i) => ({
        san: i % 2 === 0 ? "e4" : "e5",
        timeMs: 5000,
      }));
      const s = computeSignals([game({ moves })], "user");
      expect(s.openingSpeedRatio).toBeCloseTo(1, 5);
    });

    it("is < 1 when the opening is played faster than the rest", () => {
      // White: first 10 player moves at 1000ms, next 10 at 20000ms
      // Build 40 game moves (alternating) so white gets 20 moves total
      const moves = Array.from({ length: 40 }, (_, i) => {
        const isWhite = i % 2 === 0;
        const whiteIndex = Math.floor(i / 2);
        return {
          san: isWhite ? "e4" : "e5",
          timeMs: isWhite ? (whiteIndex < 10 ? 1000 : 20000) : 5000,
        };
      });
      const s = computeSignals([game({ moves })], "user");
      expect(s.openingSpeedRatio).toBeLessThan(1);
    });
  });

  describe("missing timeMs", () => {
    it("treats absent timeMs as 0ms", () => {
      const moves = [{ san: "e4" }, { san: "e5" }];
      expect(computeSignals([game({ moves })], "user").avgTimeMsPerMove).toBe(0);
    });
  });
});

// ============================================================
// classify
// ============================================================

describe("classify", () => {
  it("returns null when gamesAnalyzed is 0", () => {
    expect(classify(anarchisteSignals({ gamesAnalyzed: 0 }))).toBeNull();
  });

  it("returns a well-formed PersonalityResult", () => {
    const r = classify(anarchisteSignals())!;
    expect(r.archetype.id).toBeDefined();
    expect(r.archetype.name).toBeTruthy();
    expect(r.archetype.tagline).toBeTruthy();
    expect(r.signals).toBeDefined();
    expect(r.stats).toHaveLength(3);
    expect(typeof r.confidence).toBe("number");
  });

  describe("confidence", () => {
    it("scales linearly below 5 games", () => {
      expect(classify(anarchisteSignals({ gamesAnalyzed: 1 }))!.confidence).toBe(0.12);
      expect(classify(anarchisteSignals({ gamesAnalyzed: 4 }))!.confidence).toBe(0.48);
    });
    it("crosses the 0.618 threshold at exactly 5 games", () => {
      expect(classify(anarchisteSignals({ gamesAnalyzed: 5 }))!.confidence).toBe(0.618);
    });
    it("caps at 0.99 for many games", () => {
      expect(classify(anarchisteSignals({ gamesAnalyzed: 100 }))!.confidence).toBe(0.99);
    });
  });

  describe("archetype rules (priority order)", () => {
    it("combattant — resign rate below threshold (0.08)", () => {
      expect(
        classify(anarchisteSignals({ resignRate: 0.04 }))!.archetype.id
      ).toBe("combattant");
    });

    it("philosophe — slow (t>0.65) AND high variance (v>0.65)", () => {
      // t=(30000-2000)/38000=0.737 > 0.65, v=15000/20000=0.75 > 0.65
      expect(
        classify(anarchisteSignals({ avgTimeMsPerMove: 30000, timeVarianceMs: 15000 }))!
          .archetype.id
      ).toBe("philosophe");
    });

    it("chirurgien — high variance (v>0.65) but NOT slow (t<0.65)", () => {
      // t=(15000-2000)/38000=0.342 < 0.65, v=0.75 > 0.65
      expect(
        classify(anarchisteSignals({ avgTimeMsPerMove: 15000, timeVarianceMs: 15000 }))!
          .archetype.id
      ).toBe("chirurgien");
    });

    it("philosophe — uniformly slow (t>0.65) without high variance", () => {
      // t=0.737 > 0.65, v=5000/20000=0.25 ≤ 0.65
      expect(
        classify(anarchisteSignals({ avgTimeMsPerMove: 30000, timeVarianceMs: 5000 }))!
          .archetype.id
      ).toBe("philosophe");
    });

    it("intuitif — very fast (t<0.28), low variance", () => {
      // t=(6000-2000)/38000=0.105 < 0.28, v=0.05 ≤ 0.65
      expect(
        classify(anarchisteSignals({ avgTimeMsPerMove: 6000, timeVarianceMs: 1000 }))!
          .archetype.id
      ).toBe("intuitif");
    });

    it("theoricien — fast opening ratio (openingSpeedRatio < 0.65)", () => {
      expect(
        classify(anarchisteSignals({ openingSpeedRatio: 0.40 }))!.archetype.id
      ).toBe("theoricien");
    });

    it("barbare — high aggression (a>0.60)", () => {
      // a=0.30/0.4=0.75 > 0.60
      expect(
        classify(anarchisteSignals({ aggressionScore: 0.30 }))!.archetype.id
      ).toBe("barbare");
    });

    it("fantome — low aggression (a<0.28) AND long games (g>0.60)", () => {
      // a=0.08/0.4=0.20 < 0.28, g=(55-15)/55=0.727 > 0.60
      expect(
        classify(anarchisteSignals({ aggressionScore: 0.08, avgGameLength: 55 }))!
          .archetype.id
      ).toBe("fantome");
    });

    it("sniper — long games (g>0.60), mid aggression (not low)", () => {
      // a=0.15/0.4=0.375 ≥ 0.28, g=0.727 > 0.60
      expect(
        classify(anarchisteSignals({ aggressionScore: 0.15, avgGameLength: 55 }))!
          .archetype.id
      ).toBe("sniper");
    });

    it("anarchiste — all mid-range signals fall through every rule", () => {
      expect(classify(anarchisteSignals())!.archetype.id).toBe("anarchiste");
    });
  });

  describe("archetype data integrity", () => {
    const cases: [string, Partial<PlayerSignals>][] = [
      ["combattant", { resignRate: 0.04 }],
      ["philosophe", { avgTimeMsPerMove: 30000, timeVarianceMs: 15000 }],
      ["chirurgien", { timeVarianceMs: 15000 }],
      ["intuitif", { avgTimeMsPerMove: 6000 }],
      ["theoricien", { openingSpeedRatio: 0.40 }],
      ["barbare", { aggressionScore: 0.30 }],
      ["fantome", { aggressionScore: 0.08, avgGameLength: 55 }],
      ["sniper", { aggressionScore: 0.15, avgGameLength: 55 }],
      ["anarchiste", {}],
    ];

    for (const [expectedId, overrides] of cases) {
      it(`${expectedId} has non-empty id, name, and tagline`, () => {
        const r = classify(anarchisteSignals(overrides))!;
        expect(r.archetype.id).toBe(expectedId);
        expect(r.archetype.name.length).toBeGreaterThan(0);
        expect(r.archetype.tagline.length).toBeGreaterThan(0);
      });
    }
  });
});
