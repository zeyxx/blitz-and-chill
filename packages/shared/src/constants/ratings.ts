// Glicko-2 default parameters (per Glickman's specification)
// Both Lichess and Chess.com use Glicko-2 variants

/** Initial rating for new players */
export const INITIAL_RATING = 1500;

/** Initial Rating Deviation (high = uncertain) */
export const INITIAL_RD = 350;

/** Initial volatility (expected fluctuation) */
export const INITIAL_VOLATILITY = 0.06;

/** System constant tau — constrains volatility change.
 *  Lower = more stable ratings. Lichess uses ~0.75.
 *  Glickman recommends 0.3-1.2. */
export const GLICKO2_TAU = 0.5;

/** Maximum RD (caps at "unrated" uncertainty) */
export const MAX_RD = 350;

/** Minimum RD (prevents ratings from being "too certain") */
export const MIN_RD = 30;

/** RD decay period in days — how fast RD grows during inactivity */
export const RD_DECAY_PERIOD_DAYS = 1;

/** Number of games before a rating is considered "established" (not provisional) */
export const PROVISIONAL_GAME_COUNT = 15;

/** Matchmaking: initial ELO range for pairing */
export const MATCHMAKING_INITIAL_RANGE = 100;

/** Matchmaking: range expansion per interval */
export const MATCHMAKING_RANGE_STEP = 50;

/** Matchmaking: expansion interval in seconds */
export const MATCHMAKING_EXPAND_INTERVAL_S = 15;

/** Matchmaking: maximum range before accepting any opponent */
export const MATCHMAKING_MAX_RANGE = 400;
