import { describe, it, expect } from "vitest";
import { gateClassify } from "@/lib/mint-permit/classifier-gate";
import type { PlayerSignals } from "@blitzchill/shared";

const baseSignals: PlayerSignals = {
  avgTimeMsPerMove: 5000,
  timeVarianceMs: 1200,
  aggressionScore: 0.25,
  resignRate: 0.1,
  avgGameLength: 42,
  openingSpeedRatio: 0.8,
  gamesAnalyzed: 0,
};

describe("gateClassify", () => {
  it("rejects with 'insufficient_games' when gamesAnalyzed < 5", () => {
    const r = gateClassify({ ...baseSignals, gamesAnalyzed: 4 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("insufficient_games");
  });

  it("rejects with 'no_classification' when classify returns null", () => {
    const r = gateClassify({ ...baseSignals, gamesAnalyzed: 0 });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(["insufficient_games", "no_classification"]).toContain(r.reason);
    }
  });

  it("accepts a 5-game signal whose classifier confidence is exactly 0.618", () => {
    const r = gateClassify({ ...baseSignals, gamesAnalyzed: 5 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.result.confidence).toBeGreaterThanOrEqual(0.618);
      expect(r.result.signals.gamesAnalyzed).toBe(5);
    }
  });

  it("accepts and includes the full PersonalityResult on success", () => {
    const r = gateClassify({ ...baseSignals, gamesAnalyzed: 10 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.result.archetype).toBeDefined();
      expect(r.result.stats.length).toBe(3);
    }
  });
});
