import type { PersonalityResult } from "@blitzchill/shared";

export interface MetaplexAttribute {
  trait_type: string;
  value: string | number;
}

export interface MetaplexMetadata {
  name: string;
  description: string;
  image: string;
  attributes: MetaplexAttribute[];
}

function stripTrailingPeriod(s: string): string {
  return s.endsWith(".") ? s.slice(0, -1) : s;
}

export const CARD_SCHEMA_VERSION = "card/v2";

export type SampleAdequacy = "sketch" | "revealed" | "affirmed";

/**
 * Honest sample-size adequacy of the archetype classification, as an enum.
 * Mirrors the existing confidence tiers (<0.6 sketch / 0.6-0.9 revealed /
 * >=0.9 affirmed) reprojected onto games played — those tiers fall at 5 games
 * (0.618) and 11 games (~0.918) under the legacy confidence formula.
 * This is NOT a humanity score and NOT a skill rating.
 */
export function sampleAdequacyBucket(gamesAnalyzed: number): SampleAdequacy {
  if (gamesAnalyzed >= 11) return "affirmed";
  if (gamesAnalyzed >= 5) return "revealed";
  return "sketch";
}

export function buildMetadata(args: {
  wallet: string;
  personality: PersonalityResult;
  imageUrl: string;
}): MetaplexMetadata {
  const { archetype, signals } = args.personality;
  // C1 (privacy + FIDELITY): cosmetic-only. No wallet (the asset pubkey already
  // binds the owner), no raw behavioral signals (a re-identifying quasi-identifier
  // on an immutable public chain), and no "attestation" wording (the card is a
  // style snapshot, not a proof of anything).
  // C2 (FIDELITY): the on-Arweave "Confidence" float and raw "Games Analyzed"
  // read as a humanity/skill score; replaced by an honest sample-adequacy enum
  // + a schema version. (The on-chain attribute keeps the float for SDK
  // byte-compat — see metaplex-mint.ts buildOnChainAttributes.)
  return {
    name: `Personality Card — ${archetype.name}`,
    description: `${stripTrailingPeriod(archetype.tagline)}. An expressive snapshot of a playing style — not a skill rating, not a proof of identity.`,
    image: args.imageUrl,
    attributes: [
      { trait_type: "Archetype", value: archetype.name },
      { trait_type: "Sample Adequacy", value: sampleAdequacyBucket(signals.gamesAnalyzed) },
      { trait_type: "Schema Version", value: CARD_SCHEMA_VERSION },
    ],
  };
}
