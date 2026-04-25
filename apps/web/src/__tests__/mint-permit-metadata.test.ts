import { describe, it, expect } from "vitest";
import { buildMetadata } from "@/lib/mint-permit/metadata";
import type { PersonalityResult } from "@blitzchill/shared";

const personality: PersonalityResult = {
  archetype: { id: "sniper", name: "Le Sniper", tagline: "Strike when ready" },
  signals: {
    avgTimeMsPerMove: 5000,
    timeVarianceMs: 1200,
    aggressionScore: 0.25,
    resignRate: 0.1,
    avgGameLength: 42,
    openingSpeedRatio: 0.8,
    gamesAnalyzed: 7,
  },
  stats: [
    { label: "Temps moyen par coup", value: "5s" },
    { label: "Coups de capture", value: "25%" },
    { label: "Durée moyenne d'une partie", value: "42 coups" },
  ],
  confidence: 0.7,
};

describe("buildMetadata", () => {
  it("produces a Metaplex-shaped metadata object", () => {
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    expect(md.name).toContain("Le Sniper");
    expect(md.description).toBeTruthy();
    expect(md.image).toBe("https://example.com/img.png");
    const archAttr = md.attributes.find((a) => a.trait_type === "Archetype");
    expect(archAttr?.value).toBe("Le Sniper");
    const confAttr = md.attributes.find((a) => a.trait_type === "Confidence");
    expect(confAttr?.value).toBe("0.70");
    const gamesAttr = md.attributes.find((a) => a.trait_type === "Games Analyzed");
    expect(gamesAttr?.value).toBe(7);
  });

  it("includes wallet in properties for traceability", () => {
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    expect(md.properties?.wallet).toBe("11111111111111111111111111111111");
  });

  it("strips trailing period from tagline so description has no '..' artefact", () => {
    const personalityWithPeriod: PersonalityResult = {
      ...personality,
      archetype: { id: "intuitif", name: "L'Intuitif", tagline: "Tu n'analyses pas. Tu ressens." },
    };
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality: personalityWithPeriod,
      imageUrl: "https://example.com/img.png",
    });
    expect(md.description).not.toContain("..");
    expect(md.description).toBe(
      "Tu n'analyses pas. Tu ressens. Cognitive attestation issued by Blitz & Chill.",
    );
  });
});
