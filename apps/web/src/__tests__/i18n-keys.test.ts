import { describe, it, expect } from "vitest";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

/** Recursively collect all leaf keys from a nested object. */
function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe("i18n key parity (EN ↔ FR)", () => {
  const enKeys = collectKeys(en);
  const frKeys = collectKeys(fr);

  it("EN and FR have the same number of keys", () => {
    expect(enKeys.length).toBe(frKeys.length);
  });

  it("every EN key exists in FR", () => {
    const frSet = new Set(frKeys);
    const missing = enKeys.filter((k) => !frSet.has(k));
    expect(missing).toEqual([]);
  });

  it("every FR key exists in EN", () => {
    const enSet = new Set(enKeys);
    const missing = frKeys.filter((k) => !enSet.has(k));
    expect(missing).toEqual([]);
  });

  it("no empty string values in EN", () => {
    const empty = enKeys.filter((k) => {
      const val = k.split(".").reduce((o: any, p) => o?.[p], en);
      return val === "";
    });
    expect(empty).toEqual([]);
  });

  it("no empty string values in FR", () => {
    const empty = frKeys.filter((k) => {
      const val = k.split(".").reduce((o: any, p) => o?.[p], fr);
      return val === "";
    });
    expect(empty).toEqual([]);
  });
});
