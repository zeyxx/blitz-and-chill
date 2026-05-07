/**
 * Drift contract — the SDK's inlined ARCHETYPES catalogue MUST match
 * the canonical chess-personality source of truth.
 *
 * This test exists because the SDK file (`personality-sdk/read.ts`)
 * is intentionally drop-in for third-party dapps and therefore inlines
 * the archetype map instead of importing from `@/lib/chess-personality`.
 * Without this test, the two copies will silently drift the next time
 * someone tweaks an archetype name or tagline only in one place.
 */

import { describe, it, expect } from "vitest";
import { ARCHETYPES as CANONICAL } from "@/lib/chess-personality/archetypes";
import { ARCHETYPES as SDK } from "@/lib/personality-sdk";

describe("Personality SDK ↔ chess-personality archetypes drift contract", () => {
  it("SDK exposes every canonical archetype id", () => {
    const canonicalIds = Object.keys(CANONICAL).sort();
    const sdkIds = Object.keys(SDK).sort();
    expect(sdkIds).toEqual(canonicalIds);
  });

  it("each canonical archetype has matching name and tagline in the SDK", () => {
    for (const [id, canonical] of Object.entries(CANONICAL)) {
      const sdkEntry = SDK[id];
      expect(sdkEntry, `SDK missing archetype id "${id}"`).toBeDefined();
      expect(sdkEntry!.name, `name mismatch for "${id}"`).toBe(canonical.name);
      expect(sdkEntry!.tagline, `tagline mismatch for "${id}"`).toBe(
        canonical.tagline,
      );
    }
  });

  it("SDK has no extra archetypes the canonical map does not know about", () => {
    for (const id of Object.keys(SDK)) {
      expect(
        CANONICAL,
        `SDK has unknown archetype id "${id}" not in canonical map`,
      ).toHaveProperty(id);
    }
  });
});
