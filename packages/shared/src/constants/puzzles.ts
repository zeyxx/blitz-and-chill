export const PUZZLE_INITIAL_RATING = 1500;
export const PUZZLE_INITIAL_RD = 350;

/** Rating range for training mode: fetch puzzles within +/- this value of user's rating */
export const PUZZLE_RATING_RANGE = 200;

/** Canonical puzzle themes from Lichess database */
export const PUZZLE_THEMES = [
  "fork", "pin", "skewer", "discoveredAttack", "doubleCheck",
  "mateIn1", "mateIn2", "mateIn3", "sacrifice", "deflection",
  "decoy", "clearance", "zwischenzug", "quietMove", "promotion",
  "backRankMate", "smotheredMate", "hangingPiece", "trappedPiece",
  "attraction", "endgame", "middlegame", "opening",
  "short", "long", "oneMove", "advantage", "crushing",
] as const;

export type PuzzleTheme = (typeof PUZZLE_THEMES)[number];
