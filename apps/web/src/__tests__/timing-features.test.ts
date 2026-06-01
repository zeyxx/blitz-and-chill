import { describe, it, expect } from "vitest";
import { computeTimingFeatures } from "@/lib/chess-personality/timing-features";

const NEUTRAL = {
  moveTimeEntropy: 0,
  quantizationIndex: 0,
  burstiness: 0,
  lag1Autocorr: 0,
};

describe("computeTimingFeatures", () => {
  it("returns neutral zeros for sequences too short to characterize", () => {
    expect(computeTimingFeatures([])).toEqual(NEUTRAL);
    expect(computeTimingFeatures([3000])).toEqual(NEUTRAL);
  });

  it("flags a constant (bot-like) sequence: zero entropy, full quantization, burstiness -1", () => {
    const f = computeTimingFeatures([3000, 3000, 3000, 3000, 3000]);
    expect(f.moveTimeEntropy).toBeCloseTo(0, 5);
    expect(f.quantizationIndex).toBe(1); // 3000 sits on the 100/250/500/1000 grid
    expect(f.burstiness).toBeCloseTo(-1, 5);
    expect(f.lag1Autocorr).toBe(0); // zero variance
  });

  it("flags round-number quantization (bot-like)", () => {
    expect(computeTimingFeatures([500, 1000, 1500, 2000]).quantizationIndex).toBe(1);
  });

  it("scores off-grid human-ish times as non-quantized", () => {
    const f = computeTimingFeatures([1137, 3437, 6637, 2837, 4137]);
    expect(f.quantizationIndex).toBe(0);
  });

  it("spreads entropy across the distribution for varied times", () => {
    // five values landing in five different log-spaced bins
    const f = computeTimingFeatures([300, 800, 1500, 5000, 20000]);
    expect(f.moveTimeEntropy).toBeGreaterThan(0.5);
    expect(f.moveTimeEntropy).toBeLessThanOrEqual(1);
  });

  it("detects positive serial correlation in a monotonic sequence", () => {
    const f = computeTimingFeatures([1000, 2000, 3000, 4000, 5000, 6000]);
    // A linear ramp of 6 points has lag-1 autocorr of exactly 0.5 (strong +).
    expect(f.lag1Autocorr).toBeGreaterThanOrEqual(0.5);
  });

  it("detects negative serial correlation in an alternating sequence", () => {
    const f = computeTimingFeatures([1000, 9000, 1000, 9000, 1000, 9000]);
    expect(f.lag1Autocorr).toBeLessThan(0);
  });
});
