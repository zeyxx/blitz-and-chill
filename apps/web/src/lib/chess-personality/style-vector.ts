import type { PlayerSignals, ArchetypeId } from "@blitzchill/shared";
import { THRESHOLDS } from "./archetypes";

/**
 * Continuous "style space" — an additive reprojection of the existing 6 signals
 * onto 4 NAMED axes, the substrate for soft-membership + calibrated confidence
 * in later steps. POH Step 1 (C4): a derived VIEW only — the production
 * classifier (classifier.ts) is unchanged and this is not wired into it yet.
 *
 * The normalizers below intentionally MIRROR classifier.ts (kept private there).
 * A parity test (style-vector.test.ts) sweeps signal space asserting
 * classifyByRegion === the production cascade; a later migration step will
 * unify the two so classify() delegates here and the duplication collapses.
 */

export interface StyleVector {
  /** Decision speed: slow thinkers high, blitzers low. */
  tempo: number;
  /** Unevenness of think-time across moves. */
  volatility: number;
  /** Material-contact appetite (capture rate). */
  aggression: number;
  /** Persistence + grind length: rarely-resigns + long games high. */
  resolve: number;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

// --- normalizers (mirror classifier.ts) ---
const normalizeTime = (ms: number): number => clamp01((ms - 2000) / 38000);
const normalizeVariance = (sigmaMs: number): number => Math.min(1, sigmaMs / 20000);
const normalizeAggression = (rate: number): number => Math.min(1, rate / 0.4);
const normalizeGameLength = (moves: number): number => clamp01((moves - 15) / 55);

/** RESOLVE fuses resignRate (primary) and game length (secondary). */
const RESIGN_FLOOR = 0.16;

export function computeStyleVector(signals: PlayerSignals): StyleVector {
  return {
    tempo: normalizeTime(signals.avgTimeMsPerMove),
    volatility: normalizeVariance(signals.timeVarianceMs),
    aggression: normalizeAggression(signals.aggressionScore),
    resolve:
      0.6 * (1 - clamp01(signals.resignRate / RESIGN_FLOOR)) +
      0.4 * normalizeGameLength(signals.avgGameLength),
  };
}

/**
 * Region classifier — explicit, ordered half-spaces + anchors over the named
 * axes (plus the two raw single-signal thresholds: resignRate, openingSpeedRatio).
 * Reproduces classifier.ts's assignments exactly (parity-tested) while making the
 * priority and the regions explicit. `anarchiste` is the residual when no region
 * claims the vector — not a centroid.
 */
export function classifyByRegion(signals: PlayerSignals): ArchetypeId {
  const tempo = normalizeTime(signals.avgTimeMsPerMove);
  const volatility = normalizeVariance(signals.timeVarianceMs);
  const aggression = normalizeAggression(signals.aggressionScore);
  const gameLength = normalizeGameLength(signals.avgGameLength);
  const resignRate = signals.resignRate;
  const openingSpeedRatio = signals.openingSpeedRatio;

  // 1. combattant — never resigns (strongest single-signal half-space)
  if (resignRate < THRESHOLDS.combattant_resign_rate_max) return "combattant";
  // 2. philosophe — slow AND variable
  if (tempo > THRESHOLDS.slow_thinker && volatility > THRESHOLDS.high_time_variance) return "philosophe";
  // 3. chirurgien — variable but not uniformly slow
  if (volatility > THRESHOLDS.high_time_variance && tempo < THRESHOLDS.slow_thinker) return "chirurgien";
  // 4. philosophe — uniformly slow
  if (tempo > THRESHOLDS.slow_thinker) return "philosophe";
  // 5. intuitif — very fast
  if (tempo < THRESHOLDS.fast_thinker) return "intuitif";
  // 6. theoricien — fast openings (memorised theory)
  if (openingSpeedRatio < THRESHOLDS.theoricien_opening_speed_ratio_max) return "theoricien";
  // 7. barbare — high aggression
  if (aggression > THRESHOLDS.high_aggression) return "barbare";
  // 8. fantome — low aggression + long games
  if (aggression < THRESHOLDS.low_aggression && gameLength > THRESHOLDS.long_games) return "fantome";
  // 9. sniper — long games
  if (gameLength > THRESHOLDS.long_games) return "sniper";
  // residual
  return "anarchiste";
}
