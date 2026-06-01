import { computeTimingFeatures, type TimingFeatures } from "./timing-features";

/**
 * POH baseline harness — the deterministic measurement RIG for the future ROC
 * (Step 5). It synthesizes move-time series under known timing models and runs
 * the C3 shape features, so we can establish what bot-like vs human-ish timing
 * looks like BEFORE any real human/Maia data exists. POH Step 1 (C5).
 *
 * Pure + seeded (no Math.random / Date.now) → reproducible. A thin CLI runner
 * over this is deferred to Step 5, when the ROC is actually computed against the
 * in-product L1 bot and offline Maia games.
 */

export type TimingModel = "constant" | "uniform-round" | "human-lognormal";

/** Deterministic PRNG (mulberry32) — seeded for reproducible baselines. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard-normal sample via Box-Muller, driven by the seeded PRNG. */
function gaussian(rng: () => number): number {
  const u1 = Math.max(rng(), 1e-12);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

const CONSTANT_MS = 3000;
const AR1_PHI = 0.6; // serial-correlation strength of the human-ish model

export function simulateMoveTimes(model: TimingModel, n: number, seed: number): number[] {
  const rng = mulberry32(seed);
  const out: number[] = [];

  if (model === "constant") {
    for (let i = 0; i < n; i++) out.push(CONSTANT_MS);
    return out;
  }

  if (model === "uniform-round") {
    // Round half-second clicks {500..4000}ms — the classic naive-bot tell.
    for (let i = 0; i < n; i++) out.push(500 * (1 + Math.floor(rng() * 8)));
    return out;
  }

  // human-lognormal: AR(1)-correlated lognormal think-times (~1.5-6s), off-grid.
  let z = gaussian(rng);
  for (let i = 0; i < n; i++) {
    z = AR1_PHI * z + Math.sqrt(1 - AR1_PHI * AR1_PHI) * gaussian(rng);
    out.push(Math.round(Math.exp(8.0 + 0.55 * z)));
  }
  return out;
}

export function baselineSignature(model: TimingModel, n: number, seed: number): TimingFeatures {
  return computeTimingFeatures(simulateMoveTimes(model, n, seed));
}

export function runBaseline(n: number, seed: number): Record<TimingModel, TimingFeatures> {
  return {
    constant: baselineSignature("constant", n, seed),
    "uniform-round": baselineSignature("uniform-round", n, seed),
    "human-lognormal": baselineSignature("human-lognormal", n, seed),
  };
}
