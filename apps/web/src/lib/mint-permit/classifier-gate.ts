import type { PlayerSignals, PersonalityResult } from "@blitzchill/shared";
import { classify } from "@/lib/chess-personality/classifier";

// Trust model v1: signals are wallet-attested, not server-verified. The wallet
// signs whatever PlayerSignals payload it sends, so this gate enforces a
// floor on the *attested* games count, not on actual play. The "anti-Sybil"
// property is bounded by Solana mint cost + wallet rate-limit, not by
// classifier discipline. v2 (post-hackathon) replaces self-attestation with
// ZK proof of computation from on-chain Stockfish moves.
const MIN_ATTESTED_GAMES = 5;

export type GateResult =
  | { ok: true; result: PersonalityResult }
  | { ok: false; reason: "insufficient_attested_games" | "no_classification" };

export function gateClassify(signals: PlayerSignals): GateResult {
  if (signals.gamesAnalyzed < MIN_ATTESTED_GAMES) {
    return { ok: false, reason: "insufficient_attested_games" };
  }
  const result = classify(signals);
  if (!result) return { ok: false, reason: "no_classification" };
  return { ok: true, result };
}
