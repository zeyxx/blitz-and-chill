import type { PlayerSignals, PersonalityResult } from "@blitzchill/shared";
import { classify } from "@/lib/chess-personality/classifier";

const PHI_INV = 0.618;
const MIN_GAMES = 5;

export type GateResult =
  | { ok: true; result: PersonalityResult }
  | {
      ok: false;
      reason: "insufficient_games" | "no_classification" | "low_confidence";
    };

export function gateClassify(signals: PlayerSignals): GateResult {
  if (signals.gamesAnalyzed < MIN_GAMES) {
    return { ok: false, reason: "insufficient_games" };
  }
  const result = classify(signals);
  if (!result) return { ok: false, reason: "no_classification" };
  if (result.confidence < PHI_INV) return { ok: false, reason: "low_confidence" };
  return { ok: true, result };
}
