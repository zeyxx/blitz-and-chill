/**
 * Move-time SHAPE features — a privacy-safe, near-free behavioral pre-filter.
 *
 * Computed on-device from the per-move time series the personality pipeline
 * already materializes (then discards). They are a cheap tripwire against naive
 * fixed/uniform/round-number bot timing — NOT a humanity proof, and trivially
 * fakeable by an adversary who adds log-normal jitter. Emit only the derived
 * scalars; never the raw sequence. Pure + dependency-free → unit-testable.
 *
 * POH Step 1 (C3). Log-only: not wired into any gate or upload.
 */

export interface TimingFeatures {
  /** Shannon entropy of the log-spaced think-time histogram, normalized [0,1]. */
  moveTimeEntropy: number;
  /** Fraction of moves whose time sits on a round-number grid (100/250/500/1000ms). */
  quantizationIndex: number;
  /** Goh-Barabási burstiness (σ-μ)/(σ+μ) ∈ [-1,1]; -1 = perfectly regular. */
  burstiness: number;
  /** Pearson autocorrelation at lag 1 ∈ ~[-1,1]; ~0 for IID-timed bots. */
  lag1Autocorr: number;
}

const NEUTRAL: TimingFeatures = {
  moveTimeEntropy: 0,
  quantizationIndex: 0,
  burstiness: 0,
  lag1Autocorr: 0,
};

/** Log-spaced histogram edges (ms) → 9 bins. */
const BIN_EDGES_MS = [250, 500, 1000, 2000, 4000, 8000, 16000, 32000];
const NUM_BINS = BIN_EDGES_MS.length + 1;

/** Round-number grids humans rarely hit exactly but timers/bots often do. */
const QUANT_GRID_MS = [100, 250, 500, 1000];
const QUANT_TOL_MS = 15;

function binIndex(t: number): number {
  let bin = 0;
  for (const edge of BIN_EDGES_MS) {
    if (t >= edge) bin++;
  }
  return bin;
}

function isQuantized(t: number): boolean {
  return QUANT_GRID_MS.some((m) => {
    const r = ((t % m) + m) % m;
    return Math.min(r, m - r) <= QUANT_TOL_MS;
  });
}

export function computeTimingFeatures(timesMs: number[]): TimingFeatures {
  const n = timesMs.length;
  if (n < 2) return { ...NEUTRAL };

  const mean = timesMs.reduce((s, v) => s + v, 0) / n;
  const sumSq = timesMs.reduce((s, v) => s + (v - mean) ** 2, 0);
  const sd = Math.sqrt(sumSq / n);

  // Entropy over the log-spaced histogram.
  const counts = new Array<number>(NUM_BINS).fill(0);
  for (const t of timesMs) {
    const b = binIndex(t);
    counts[b] = (counts[b] ?? 0) + 1;
  }
  let h = 0;
  for (const c of counts) {
    if (c > 0) {
      const p = c / n;
      h -= p * Math.log(p);
    }
  }
  const moveTimeEntropy = h / Math.log(NUM_BINS);

  // Round-number quantization rate.
  let quantized = 0;
  for (const t of timesMs) {
    if (isQuantized(t)) quantized++;
  }
  const quantizationIndex = quantized / n;

  // Burstiness (Goh-Barabási). Regular/constant → -1.
  const burstiness = sd + mean === 0 ? 0 : (sd - mean) / (sd + mean);

  // Lag-1 autocorrelation. Zero variance → 0 (undefined, treated neutral).
  let cross = 0;
  for (let i = 1; i < n; i++) {
    cross += (timesMs[i]! - mean) * (timesMs[i - 1]! - mean);
  }
  const lag1Autocorr = sumSq === 0 ? 0 : cross / sumSq;

  return { moveTimeEntropy, quantizationIndex, burstiness, lag1Autocorr };
}
