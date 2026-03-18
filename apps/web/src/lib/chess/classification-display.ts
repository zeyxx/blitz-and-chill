import type { MoveClassification } from "@blitzchill/shared";

/** Chess annotation symbols for each classification */
export const CLASSIFICATION_SYMBOLS: Record<MoveClassification, string> = {
  brilliant: "!!",
  best: "!",
  excellent: "",
  good: "",
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

/** Tailwind CSS color class for each classification */
export const CLASSIFICATION_COLORS: Record<MoveClassification, string> = {
  brilliant: "text-cyan-400",
  best: "text-green-500",
  excellent: "text-green-400",
  good: "text-green-300",
  inaccuracy: "text-yellow-400",
  mistake: "text-orange-400",
  blunder: "text-red-500",
};
