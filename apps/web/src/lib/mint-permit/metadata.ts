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

export function buildMetadata(args: {
  wallet: string;
  personality: PersonalityResult;
  imageUrl: string;
}): MetaplexMetadata {
  const { archetype, signals, confidence } = args.personality;
  // C1 (privacy + FIDELITY): cosmetic-only. No wallet (the asset pubkey already
  // binds the owner), no raw behavioral signals (a re-identifying quasi-identifier
  // on an immutable public chain), and no "attestation" wording (the card is a
  // style snapshot, not a proof of anything). Confidence/Games kept here pending
  // the C2 relabel to a sample_adequacy enum.
  return {
    name: `Personality Card — ${archetype.name}`,
    description: `${stripTrailingPeriod(archetype.tagline)}. An expressive snapshot of a playing style — not a skill rating, not a proof of identity.`,
    image: args.imageUrl,
    attributes: [
      { trait_type: "Archetype", value: archetype.name },
      { trait_type: "Confidence", value: confidence.toFixed(2) },
      { trait_type: "Games Analyzed", value: signals.gamesAnalyzed },
    ],
  };
}
