import { describe, it, expect } from "vitest";
import { computeStyleVector, classifyByRegion } from "@/lib/chess-personality/style-vector";
import { classify } from "@/lib/chess-personality/classifier";
import type { PlayerSignals } from "@blitzchill/shared";

function baseSignals(overrides: Partial<PlayerSignals> = {}): PlayerSignals {
  return {
    avgTimeMsPerMove: 15000,
    timeVarianceMs: 1000,
    aggressionScore: 0.15,
    resignRate: 0.2,
    avgGameLength: 30,
    openingSpeedRatio: 0.9,
    gamesAnalyzed: 10,
    ...overrides,
  };
}

// Canonical exemplars — identical to chess-personality.test.ts's rule table.
const CASES: [string, Partial<PlayerSignals>][] = [
  ["combattant", { resignRate: 0.04 }],
  ["philosophe", { avgTimeMsPerMove: 30000, timeVarianceMs: 15000 }],
  ["chirurgien", { timeVarianceMs: 15000 }],
  ["intuitif", { avgTimeMsPerMove: 6000 }],
  ["theoricien", { openingSpeedRatio: 0.4 }],
  ["barbare", { aggressionScore: 0.3 }],
  ["fantome", { aggressionScore: 0.08, avgGameLength: 55 }],
  ["sniper", { aggressionScore: 0.15, avgGameLength: 55 }],
  ["anarchiste", {}],
];

describe("computeStyleVector", () => {
  it("projects the 6 signals onto 4 named axes", () => {
    const v = computeStyleVector(baseSignals());
    expect(v.tempo).toBeCloseTo(0.342, 3); // (15000-2000)/38000
    expect(v.volatility).toBeCloseTo(0.05, 3); // 1000/20000
    expect(v.aggression).toBeCloseTo(0.375, 3); // 0.15/0.4
    // resolve = 0.6*(1-clamp(0.20/0.16)) + 0.4*normGameLength(30) = 0 + 0.4*0.2727
    expect(v.resolve).toBeCloseTo(0.109, 3);
  });

  it("clamps every axis to [0,1]", () => {
    const v = computeStyleVector(
      baseSignals({
        avgTimeMsPerMove: 999999,
        timeVarianceMs: 999999,
        aggressionScore: 5,
        avgGameLength: 999,
        resignRate: 0,
      }),
    );
    for (const k of ["tempo", "volatility", "aggression", "resolve"] as const) {
      expect(v[k]).toBeGreaterThanOrEqual(0);
      expect(v[k]).toBeLessThanOrEqual(1);
    }
  });

  it("raises resolve for players who rarely resign and grind long games", () => {
    const folds = computeStyleVector(baseSignals({ resignRate: 0.5, avgGameLength: 20 }));
    const grinder = computeStyleVector(baseSignals({ resignRate: 0.0, avgGameLength: 60 }));
    expect(grinder.resolve).toBeGreaterThan(folds.resolve);
  });
});

describe("classifyByRegion", () => {
  it.each(CASES)(
    "assigns %s on its canonical exemplar, matching the production cascade",
    (expectedId, overrides) => {
      const s = baseSignals(overrides);
      expect(classifyByRegion(s)).toBe(expectedId);
      expect(classify(s)!.archetype.id).toBe(expectedId);
    },
  );

  it("matches the production classifier across a swept grid (full parity)", () => {
    const times = [3000, 10000, 20000, 35000];
    const variances = [500, 10000, 16000];
    const aggressions = [0.05, 0.2, 0.35];
    const resigns = [0.04, 0.2];
    const lengths = [20, 55];
    const openings = [0.4, 0.9];
    let checked = 0;
    for (const avgTimeMsPerMove of times)
      for (const timeVarianceMs of variances)
        for (const aggressionScore of aggressions)
          for (const resignRate of resigns)
            for (const avgGameLength of lengths)
              for (const openingSpeedRatio of openings) {
                const s = baseSignals({
                  avgTimeMsPerMove,
                  timeVarianceMs,
                  aggressionScore,
                  resignRate,
                  avgGameLength,
                  openingSpeedRatio,
                });
                expect(classifyByRegion(s)).toBe(classify(s)!.archetype.id);
                checked++;
              }
    expect(checked).toBe(288);
  });
});
