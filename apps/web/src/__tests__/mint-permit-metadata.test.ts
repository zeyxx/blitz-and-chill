import { describe, it, expect } from "vitest";
import { buildMetadata, sampleAdequacyBucket } from "@/lib/mint-permit/metadata";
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

describe("sampleAdequacyBucket", () => {
  // Buckets mirror the existing confidence tiers reprojected onto games-played:
  // <0.6 (sketch), 0.6-0.9 (revealed), >=0.9 (affirmed). With the legacy
  // confidence formula those tiers fall at 5 games (0.618) and 11 games (~0.918).
  it("returns 'sketch' below the 5-game floor", () => {
    expect(sampleAdequacyBucket(0)).toBe("sketch");
    expect(sampleAdequacyBucket(4)).toBe("sketch");
  });
  it("returns 'revealed' from 5 to 10 games", () => {
    expect(sampleAdequacyBucket(5)).toBe("revealed");
    expect(sampleAdequacyBucket(10)).toBe("revealed");
  });
  it("returns 'affirmed' from 11 games up", () => {
    expect(sampleAdequacyBucket(11)).toBe("affirmed");
    expect(sampleAdequacyBucket(250)).toBe("affirmed");
  });
});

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
  // wallet-keyed behavioral fingerprint. The asset pubkey already binds the owner.
  it("does not leak the wallet anywhere in the metadata", () => {
    const md = buildMetadata({
      wallet: "SECRETWALLETDONOTLEAK1111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    expect(JSON.stringify(md)).not.toContain("SECRETWALLETDONOTLEAK");
  });

  // C1 (privacy): raw behavioral signal values must not be published.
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

  // C2 (FIDELITY): the misleading "Confidence" float (sample-adequacy dressed as
  // a score) is replaced by an honest "Sample Adequacy" enum; raw games count is
  // not published either.
  it("exposes sample adequacy as an enum, not a confidence float", () => {
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    const traitTypes = md.attributes.map((a) => a.trait_type);
    expect(traitTypes).not.toContain("Confidence");
    expect(traitTypes).not.toContain("Games Analyzed");
    const adequacy = md.attributes.find((a) => a.trait_type === "Sample Adequacy");
    expect(adequacy?.value).toBe("revealed"); // 7 games
  });

  // C2: schema version lets readers distinguish v1 (legacy float) from v2 cards.
  it("carries a card schema version", () => {
    const md = buildMetadata({
      wallet: "11111111111111111111111111111111",
      personality,
      imageUrl: "https://example.com/img.png",
    });
    const schema = md.attributes.find((a) => a.trait_type === "Schema Version");
    expect(schema?.value).toBe("card/v2");
  });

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
