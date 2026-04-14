// Chess Personality — types shared between web API and future consumers

export type ArchetypeId =
  | "fantome"
  | "barbare"
  | "sniper"
  | "anarchiste"
  | "philosophe"
  | "intuitif"
  | "theoricien"
  | "combattant"
  | "chirurgien";

export interface PlayerSignals {
  /** Average milliseconds spent per move */
  avgTimeMsPerMove: number;
  /** Standard deviation of time per move (ms) */
  timeVarianceMs: number;
  /** Ratio of capturing moves to total moves (0–1) */
  aggressionScore: number;
  /** Ratio of games ended by resignation to total finished games (0–1) */
  resignRate: number;
  /** Average number of moves per game */
  avgGameLength: number;
  /**
   * Ratio of avg time for first 10 moves vs avg time for all moves.
   * < 1.0 means opening moves are faster (memorised theory).
   * > 1.0 means opening moves are slower.
   */
  openingSpeedRatio: number;
  /** Number of finished games used to compute these signals */
  gamesAnalyzed: number;
}

export interface ArchetypeInfo {
  id: ArchetypeId;
  name: string;
  tagline: string;
}

export type PersonalityConfidence = "low" | "medium" | "high";

export interface PersonalityResult {
  archetype: ArchetypeInfo;
  signals: PlayerSignals;
  /** Human-readable stat highlights shown on the card (3 items) */
  stats: { label: string; value: string }[];
  confidence: PersonalityConfidence;
}
