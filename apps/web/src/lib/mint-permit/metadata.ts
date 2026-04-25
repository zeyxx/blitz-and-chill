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
  properties?: { wallet: string };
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
  return {
    name: `Personality Card — ${archetype.name}`,
    description: `${stripTrailingPeriod(archetype.tagline)}. Cognitive attestation issued by Blitz & Chill.`,
    image: args.imageUrl,
    attributes: [
      { trait_type: "Archetype", value: archetype.name },
      { trait_type: "Confidence", value: confidence.toFixed(2) },
      { trait_type: "Games Analyzed", value: signals.gamesAnalyzed },
      { trait_type: "Avg Time (ms)", value: Math.round(signals.avgTimeMsPerMove) },
      { trait_type: "Aggression", value: signals.aggressionScore.toFixed(2) },
    ],
    properties: { wallet: args.wallet },
  };
}
