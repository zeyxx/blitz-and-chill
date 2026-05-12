import { describe, expect, it } from "vitest";
import { ARCHETYPES } from "@/lib/chess-personality/archetypes";
import enMessages from "../../messages/en.json";
import frMessages from "../../messages/fr.json";

type MessageBundle = {
  archetype: Record<string, { tagline: string }>;
};

const en = enMessages as unknown as MessageBundle;
const fr = frMessages as unknown as MessageBundle;

describe("archetype i18n catalogue", () => {
  it("covers every canonical archetype id in EN", () => {
    for (const id of Object.keys(ARCHETYPES)) {
      expect(en.archetype?.[id]?.tagline, `EN tagline missing for ${id}`).toBeTruthy();
    }
  });

  it("covers every canonical archetype id in FR", () => {
    for (const id of Object.keys(ARCHETYPES)) {
      expect(fr.archetype?.[id]?.tagline, `FR tagline missing for ${id}`).toBeTruthy();
    }
  });

  it("FR tagline equals canonical from archetypes.ts (single source of truth)", () => {
    for (const [id, info] of Object.entries(ARCHETYPES)) {
      expect(
        fr.archetype[id]?.tagline,
        `FR tagline for ${id} drifted from canonical`,
      ).toBe(info.tagline);
    }
  });

  it("EN catalogue contains no FR-language strings (smoke check)", () => {
    for (const [id, entry] of Object.entries(en.archetype ?? {})) {
      // Heuristic: canonical FR strings start with "Tu" / "Ton" / "Ta" / "Chaque" / "Rapide"
      // — none of those should appear as the EN string verbatim.
      expect(
        Object.values(ARCHETYPES).map((a) => a.tagline).includes(entry.tagline),
        `EN tagline for ${id} appears to be the FR canonical string`,
      ).toBe(false);
    }
  });
});
