// ============ Analysis Types ============

/** Engine evaluation score — either centipawns or mate-in-N */
export type EngineScore =
  | { type: "cp"; value: number }
  | { type: "mate"; value: number };

/** A single principal variation line from the engine */
export interface PVLine {
  /** MultiPV index (1-based) */
  pvIndex: number;
  /** Search depth reached */
  depth: number;
  /** Evaluation score */
  score: EngineScore;
  /** Sequence of moves in UCI notation (e.g. ["e2e4", "e7e5"]) */
  moves: string[];
}

/** Full evaluation for a single position */
export interface PositionEval {
  /** FEN of the position */
  fen: string;
  /** Move index (-1 = start position, 0 = after first move, etc.) */
  moveIndex: number;
  /** Best lines found (up to MultiPV count) */
  lines: PVLine[];
  /** Final depth searched */
  depth: number;
}

/** Move quality classification */
export type MoveClassification =
  | "brilliant"
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder";

/** Classification symbol for display */
export const CLASSIFICATION_SYMBOLS: Record<MoveClassification, string> = {
  brilliant: "!!",
  best: "!",
  excellent: "",
  good: "",
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

/** CSS color class for each classification */
export const CLASSIFICATION_COLORS: Record<MoveClassification, string> = {
  brilliant: "text-cyan-400",
  best: "text-green-500",
  excellent: "text-green-400",
  good: "text-green-300",
  inaccuracy: "text-yellow-400",
  mistake: "text-orange-400",
  blunder: "text-red-500",
};

/** Analysis of a single move */
export interface MoveAnalysis {
  /** Move index (0-based) */
  moveIndex: number;
  /** SAN notation of the move played */
  san: string;
  /** Evaluation before the move */
  evalBefore: EngineScore;
  /** Evaluation after the move */
  evalAfter: EngineScore;
  /** Centipawn loss (always >= 0) */
  cpLoss: number;
  /** Classification based on CP loss */
  classification: MoveClassification;
  /** Best move the engine found (UCI notation) */
  bestMove: string;
  /** Was the played move the engine's top choice? */
  isTopEngine: boolean;
}

/** Analysis depth presets */
export type AnalysisPreset = "quick" | "precise" | "deep";

/** Configuration for an analysis run */
export interface AnalysisConfig {
  /** Search depth */
  depth: number;
  /** Number of principal variations */
  multiPV: number;
  /** Display label */
  label: string;
  /** Preset key */
  preset: AnalysisPreset;
}

/** Predefined analysis presets */
export const ANALYSIS_PRESETS: Record<AnalysisPreset, AnalysisConfig> = {
  quick: { depth: 18, multiPV: 3, label: "Quick", preset: "quick" },
  precise: { depth: 22, multiPV: 3, label: "Precise", preset: "precise" },
  deep: { depth: 26, multiPV: 3, label: "Deep", preset: "deep" },
};

/** Analysis run status */
export type AnalysisStatus = "idle" | "initializing" | "running" | "complete" | "error" | "cancelled";

/** Progress of an ongoing analysis */
export interface AnalysisProgress {
  /** Total positions to analyze */
  total: number;
  /** Positions analyzed so far */
  current: number;
  /** Current depth being searched (for current position) */
  currentDepth: number;
}
