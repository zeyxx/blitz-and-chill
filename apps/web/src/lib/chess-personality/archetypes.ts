import type { ArchetypeId, ArchetypeInfo } from "@blitzchill/shared";

/**
 * Archetype definitions v0 — names and taglines are intentional hypotheses.
 * They will evolve as real player data accumulates.
 */
export const ARCHETYPES: Record<ArchetypeId, ArchetypeInfo> = {
  fantome: {
    id: "fantome",
    name: "Le Fantôme",
    tagline: "Tu ne sacrifies pas. Tu étrangles.",
  },
  barbare: {
    id: "barbare",
    name: "Le Barbare",
    tagline: "Ton roi ennemi tremble avant la partie.",
  },
  sniper: {
    id: "sniper",
    name: "Le Sniper",
    tagline: "Chaque coup est une promesse tenue.",
  },
  anarchiste: {
    id: "anarchiste",
    name: "L'Anarchiste",
    tagline: "Ta stratégie c'est le chaos. Ça marche parfois.",
  },
  philosophe: {
    id: "philosophe",
    name: "Le Philosophe",
    tagline: "Tu joues où les autres ne regardent pas encore.",
  },
  intuitif: {
    id: "intuitif",
    name: "L'Intuitif",
    tagline: "Tu n'analyses pas. Tu ressens.",
  },
  theoricien: {
    id: "theoricien",
    name: "Le Théoricien",
    tagline: "Tu sors du livre et tu paniques.",
  },
  combattant: {
    id: "combattant",
    name: "Le Combattant",
    tagline: "Tu ne résignes jamais. Jamais.",
  },
  chirurgien: {
    id: "chirurgien",
    name: "Le Chirurgien",
    tagline: "Rapide sur l'évident. Chirurgical sur le crucial.",
  },
};

/**
 * Classification thresholds — all values are tunable without touching logic.
 * Signals are normalized 0–1 before comparison (see classifier.ts).
 */
export const THRESHOLDS = {
  /** resign_rate below this → Combattant */
  combattant_resign_rate_max: 0.08,
  /** time_variance_normalized above this → time-volatile player */
  high_time_variance: 0.65,
  /** avg_time_normalized above this → slow thinker */
  slow_thinker: 0.65,
  /** avg_time_normalized below this → fast thinker */
  fast_thinker: 0.28,
  /** opening_speed_ratio below this → fast openings (theory) */
  theoricien_opening_speed_ratio_max: 0.65,
  /** aggression_normalized above this → aggressive player */
  high_aggression: 0.60,
  /** aggression_normalized below this → non-aggressive */
  low_aggression: 0.28,
  /** game_length_normalized above this → endgame player */
  long_games: 0.60,
};
