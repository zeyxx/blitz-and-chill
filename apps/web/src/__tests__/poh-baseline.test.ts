import { describe, it, expect } from "vitest";
import {
  simulateMoveTimes,
  baselineSignature,
  runBaseline,
} from "@/lib/chess-personality/poh-baseline";

describe("poh baseline harness", () => {
  it("is reproducible for a fixed seed (deterministic rig)", () => {
    expect(simulateMoveTimes("human-lognormal", 40, 7)).toEqual(
      simulateMoveTimes("human-lognormal", 40, 7),
    );
    expect(baselineSignature("human-lognormal", 40, 7)).toEqual(
      baselineSignature("human-lognormal", 40, 7),
    );
    expect(runBaseline(50, 3)).toEqual(runBaseline(50, 3));
  });

  it("separates naive bot timing from human-ish timing on the shape features", () => {
    const constant = baselineSignature("constant", 60, 1);
    const round = baselineSignature("uniform-round", 60, 1);
    const human = baselineSignature("human-lognormal", 60, 1);

    // entropy: a constant clock has zero spread; a human spreads across bins
    expect(constant.moveTimeEntropy).toBeCloseTo(0, 5);
    expect(human.moveTimeEntropy).toBeGreaterThan(constant.moveTimeEntropy);

    // quantization: round-number models sit on the grid; humans mostly don't
    expect(round.quantizationIndex).toBe(1);
    expect(human.quantizationIndex).toBeLessThan(round.quantizationIndex);

    // burstiness: a constant clock is maximally regular (-1)
    expect(constant.burstiness).toBeCloseTo(-1, 5);
    expect(human.burstiness).toBeGreaterThan(constant.burstiness);
  });

  it("produces a full signature per model", () => {
    const sig = runBaseline(40, 9);
    expect(Object.keys(sig).sort()).toEqual([
      "constant",
      "human-lognormal",
      "uniform-round",
    ]);
    for (const f of Object.values(sig)) {
      expect(typeof f.moveTimeEntropy).toBe("number");
      expect(typeof f.quantizationIndex).toBe("number");
      expect(typeof f.burstiness).toBe("number");
      expect(typeof f.lag1Autocorr).toBe("number");
    }
  });
});
