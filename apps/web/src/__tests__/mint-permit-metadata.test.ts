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
  });

  // C1 (privacy): the immutable, public Arweave document must not carry a
  // wallet-keyed behavioral fingerprint. The asset pubkey already binds the
  // owner, so the wallet is both redundant and re-identifying.
  it("does not leak the wallet anywhere in the metadata", () => {
    const md = buildMetadata({
      wallet: "SECRETWALLETDONOTLEAK1111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    expect(JSON.stringify(md)).not.toContain("SECRETWALLETDONOTLEAK");
  });

  // C1 (privacy): raw behavioral signal values (a Sweeney-style quasi-identifier)
  // must not be published on an immutable public chain.
  it("does not leak raw behavioral signals as attributes", () => {
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    const traitTypes = md.attributes.map((a) => a.trait_type);
    expect(traitTypes).not.toContain("Avg Time (ms)");
    expect(traitTypes).not.toContain("Aggression");
    expect(
      traitTypes.some((t) => /time|aggression|variance|resign|opening/i.test(t)),
    ).toBe(false);
  });

  // C1 (FIDELITY): the card is a cosmetic style snapshot, not a "cognitive
  // attestation" — the description must not imply verification it does not have.
  it("describes the card as a cosmetic style snapshot, not a cognitive attestation", () => {
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    expect(md.description).toContain("Strike when ready");
    expect(md.description).not.toMatch(/attestation/i);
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
    expect(md.description).toContain("Tu n'analyses pas. Tu ressens");
  });
});
