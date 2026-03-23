/**
 * Glicko-2 rating system implementation.
 * Based on Mark Glickman's paper (Boston University, 2022).
 * http://www.glicko.net/glicko/glicko2.pdf
 */

import { GLICKO2_TAU, MIN_RD, MAX_RD } from "../constants/ratings";

const SCALE = 173.7178;
const EPSILON = 1e-6;
/** Glickman recommends 10-20 iterations; 100 is a generous safety net. */
const MAX_ITERATIONS = 100;

export interface RatingInput {
  rating: number;
  rd: number;
  volatility: number;
}

export interface GameOutcome {
  opponentRating: number;
  opponentRd: number;
  /** 1.0 = win, 0.5 = draw, 0.0 = loss */
  score: number;
}

export interface RatingOutput {
  rating: number;
  rd: number;
  volatility: number;
}

// --- Helper functions (Glicko-2 scale) ---

function g(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
}

function E(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));
}

/**
 * Calculate new Glicko-2 rating after a set of games.
 *
 * @param player  Current player rating state
 * @param outcomes  Array of game outcomes (can be 1 game for real-time)
 * @param tau  System constant (default from constants)
 * @returns  Updated rating state
 */
export function calculateGlicko2(
  player: RatingInput,
  outcomes: GameOutcome[],
  tau: number = GLICKO2_TAU
): RatingOutput {
  // Step 2: Convert to Glicko-2 scale
  const mu = (player.rating - 1500) / SCALE;
  const phi = player.rd / SCALE;
  const sigma = player.volatility;

  // No games: only RD increases (Step 6 only)
  if (outcomes.length === 0) {
    const phiStar = Math.sqrt(phi * phi + sigma * sigma);
    const newRd = clampRd(phiStar * SCALE);
    return { rating: player.rating, rd: newRd, volatility: sigma };
  }

  // Convert opponents to Glicko-2 scale
  const opps = outcomes.map((o) => ({
    muJ: (o.opponentRating - 1500) / SCALE,
    phiJ: o.opponentRd / SCALE,
    score: o.score,
  }));

  // Step 3: Compute estimated variance v
  let vInv = 0;
  for (const opp of opps) {
    const gJ = g(opp.phiJ);
    const eJ = E(mu, opp.muJ, opp.phiJ);
    vInv += gJ * gJ * eJ * (1 - eJ);
  }
  const v = 1 / vInv;

  // Step 4: Compute estimated improvement delta
  let deltaSum = 0;
  for (const opp of opps) {
    const gJ = g(opp.phiJ);
    const eJ = E(mu, opp.muJ, opp.phiJ);
    deltaSum += gJ * (opp.score - eJ);
  }
  const delta = v * deltaSum;

  // Step 5: Compute new volatility sigma' (Illinois algorithm)
  const a = Math.log(sigma * sigma);
  const phi2 = phi * phi;
  const delta2 = delta * delta;
  const tau2 = tau * tau;

  function f(x: number): number {
    const ex = Math.exp(x);
    const denom = phi2 + v + ex;
    return ((ex * (delta2 - phi2 - v - ex)) / (2 * denom * denom)) - ((x - a) / tau2);
  }

  // Initial bracket [A, B]
  let A = a;
  let B: number;

  if (delta2 > phi2 + v) {
    B = Math.log(delta2 - phi2 - v);
  } else {
    let k = 1;
    while (f(a - k * tau) < 0 && k < MAX_ITERATIONS) {
      k++;
    }
    B = a - k * tau;
  }

  let fA = f(A);
  let fB = f(B);

  // Illinois method iteration (guarded against non-convergence)
  let iterations = 0;
  while (Math.abs(B - A) > EPSILON && iterations < MAX_ITERATIONS) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);

    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA = fA / 2;
    }

    B = C;
    fB = fC;
    iterations++;
  }

  const sigmaPrime = Math.exp(A / 2);

  // Step 6: Pre-rating period RD
  const phiStar = Math.sqrt(phi2 + sigmaPrime * sigmaPrime);

  // Step 7: New rating and RD
  const phiPrime = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muPrime = mu + phiPrime * phiPrime * deltaSum;

  // Step 8: Convert back to Glicko scale
  const newRating = SCALE * muPrime + 1500;
  const newRd = clampRd(SCALE * phiPrime);

  return {
    rating: Math.round(newRating * 100) / 100,
    rd: Math.round(newRd * 100) / 100,
    volatility: Math.round(sigmaPrime * 100000) / 100000,
  };
}

function clampRd(rd: number): number {
  return Math.max(MIN_RD, Math.min(MAX_RD, rd));
}
