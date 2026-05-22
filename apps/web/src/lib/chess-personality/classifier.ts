import type {
  PlayerSignals,
  ArchetypeId,
  ArchetypeInfo,
  PersonalityResult,
  PersonalityConfidence,
} from "@blitzchill/shared";
import { ARCHETYPES, THRESHOLDS } from "./archetypes";

// --- Normalization helpers ---

/** avgTimeMsPerMove: 2s=0, 40s=1 */
function normalizeTime(ms: number): number {
  return Math.min(1, Math.max(0, (ms - 2000) / 38000));
}

/** timeVarianceMs: 0ms σ=0, 20s σ=1 */
function normalizeVariance(σMs: number): number {
  return Math.min(1, σMs / 20000);
}

/** aggressionScore: capture rate — 0.4+ = max (1.0) */
function normalizeAggression(rate: number): number {
  return Math.min(1, rate / 0.4);
}

/** avgGameLength: 15 moves=0, 70 moves=1 */
function normalizeGameLength(moves: number): number {
  return Math.min(1, Math.max(0, (moves - 15) / 55));
}

// --- Classification ---

/**
 * ARCHETYPE INFERENCE (NOT VERIFICATION)
 *
 * This classifier assigns one of 9 archetypes based on chess behavior patterns.
 * It is a HEURISTIC pattern-matching system, not a proof of human authenticity.
 *
 * Rules are ordered by signal strength — first match wins.
 * Thresholds are in archetypes.ts and can be tuned without touching this logic.
 *
 * IMPORTANT: This does NOT distinguish human from bot. It categorizes playing style.
 * V1 (current) = heuristic rules only. V2 will add statistical validation.
 */
function classifyArchetype(signals: PlayerSignals): ArchetypeId {
  const t = normalizeTime(signals.avgTimeMsPerMove);
  const v = normalizeVariance(signals.timeVarianceMs);
  const a = normalizeAggression(signals.aggressionScore);
  const g = normalizeGameLength(signals.avgGameLength);
  const r = signals.resignRate;
  const o = signals.openingSpeedRatio;

  // 1. Combattant — never resigns (strongest, most distinctive signal)
  if (r < THRESHOLDS.combattant_resign_rate_max) return "combattant";

  // 2. Philosophe — very slow and variable (deep thinker)
  if (t > THRESHOLDS.slow_thinker && v > THRESHOLDS.high_time_variance) return "philosophe";

  // 3. Chirurgien — high time variance but not uniformly slow
  if (v > THRESHOLDS.high_time_variance && t < THRESHOLDS.slow_thinker) return "chirurgien";

  // 4. Philosophe (uniform slow) — slow without variance
  if (t > THRESHOLDS.slow_thinker) return "philosophe";

  // 5. Intuitif — very fast
  if (t < THRESHOLDS.fast_thinker) return "intuitif";

  // 6. Théoricien — fast openings (memorised theory)
  if (o < THRESHOLDS.theoricien_opening_speed_ratio_max) return "theoricien";

  // 7. Barbare — high aggression
  if (a > THRESHOLDS.high_aggression) return "barbare";

  // 8. Fantôme — low aggression + long games (positional suffocation)
  if (a < THRESHOLDS.low_aggression && g > THRESHOLDS.long_games) return "fantome";

  // 9. Sniper — long games (endgame conversion)
  if (g > THRESHOLDS.long_games) return "sniper";

  // Fallback
  return "anarchiste";
}

function computeConfidence(gamesAnalyzed: number): PersonalityConfidence {
  if (gamesAnalyzed === 0) return 0;

  // CONFIDENCE = SAMPLE SIZE ADEQUACY, NOT VERIFICATION STRENGTH
  // 5 games = threshold where signal stability is assumed sufficient for archetype assignment.
  // NOT "0.618 = 61.8% human probability" or "verified identity"
  // Confidence is purely a function of gamesAnalyzed. More games = higher confidence in pattern stability.
  // This is heuristic, not statistical (V2 will add true ROC curve validation).
  if (gamesAnalyzed >= 5) {
    return Math.min(0.99, 0.618 + (gamesAnalyzed - 5) * 0.05);
  }
  return 0.12 * gamesAnalyzed;
}

function buildStats(signals: PlayerSignals): { label: string; value: string }[] {
  const avgSec = Math.round(signals.avgTimeMsPerMove / 1000);
  const capturePercent = Math.round(signals.aggressionScore * 100);
  const resignPercent = Math.round(signals.resignRate * 100);
  const avgMoves = Math.round(signals.avgGameLength);

  // Pick the 3 most interesting stats for this player
  return [
    { label: "Temps moyen par coup", value: `${avgSec}s` },
    { label: "Coups de capture", value: `${capturePercent}%` },
    { label: "Durée moyenne d'une partie", value: `${avgMoves} coups` },
  ];
}

/**
 * Given computed signals, returns a full PersonalityResult.
 * Returns null only if gamesAnalyzed === 0.
 */
export function classify(signals: PlayerSignals): PersonalityResult | null {
  if (signals.gamesAnalyzed === 0) return null;

  const archetypeId = classifyArchetype(signals);
  const archetype: ArchetypeInfo = ARCHETYPES[archetypeId];

  return {
    archetype,
    signals,
    stats: buildStats(signals),
    confidence: computeConfidence(signals.gamesAnalyzed),
  };
}
