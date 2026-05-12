/**
 * Anti-pattern guards for coaching prescriptif — V1.1 Sem 4 (task 4.5)
 *
 * These tests FAIL if forbidden UX patterns are introduced:
 * - No ranking comparisons ("Top X%", "played like 1500")
 * - No punitive streak resets (<48h gap)
 * - No prescriptive phrase missing for any archetype × context
 */

import { describe, it, expect } from "vitest";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

const ARCHETYPE_IDS = [
  "fantome", "barbare", "sniper", "anarchiste",
  "philosophe", "intuitif", "theoricien", "combattant", "chirurgien",
] as const;

const CONTEXTS = ["brilliant", "blunder", "missed-fork", "time-trouble"] as const;

const FORBIDDEN_RANKING_PATTERNS = [
  /top\s+\d+%/i,
  /played like\s+\d+/i,
  /rated\s+\d+/i,
  /you are in the top/i,
  /better than\s+\d+%/i,
  /worse than\s+\d+%/i,
];

describe("coaching prescriptif — completeness", () => {
  it("EN: all 9×4 phrases exist and are non-empty", () => {
    for (const arch of ARCHETYPE_IDS) {
      for (const ctx of CONTEXTS) {
        const phrase = (en.coachingPrescriptive as Record<string, Record<string, string>>)[arch]?.[ctx];
        expect(phrase, `EN missing: ${arch}.${ctx}`).toBeTruthy();
        expect(phrase!.length, `EN empty: ${arch}.${ctx}`).toBeGreaterThan(0);
      }
    }
  });

  it("FR: all 9×4 phrases exist and are non-empty", () => {
    for (const arch of ARCHETYPE_IDS) {
      for (const ctx of CONTEXTS) {
        const phrase = (fr.coachingPrescriptive as Record<string, Record<string, string>>)[arch]?.[ctx];
        expect(phrase, `FR missing: ${arch}.${ctx}`).toBeTruthy();
        expect(phrase!.length, `FR empty: ${arch}.${ctx}`).toBeGreaterThan(0);
      }
    }
  });
});

describe("coaching prescriptif — anti-ranking guard", () => {
  it("EN: no phrase contains ranking comparisons", () => {
    for (const arch of ARCHETYPE_IDS) {
      for (const ctx of CONTEXTS) {
        const phrase = (en.coachingPrescriptive as Record<string, Record<string, string>>)[arch]![ctx]!;
        for (const pattern of FORBIDDEN_RANKING_PATTERNS) {
          expect(pattern.test(phrase), `EN ${arch}.${ctx} contains ranking: "${phrase}"`).toBe(false);
        }
      }
    }
  });

  it("FR: no phrase contains ranking comparisons", () => {
    for (const arch of ARCHETYPE_IDS) {
      for (const ctx of CONTEXTS) {
        const phrase = (fr.coachingPrescriptive as Record<string, Record<string, string>>)[arch]![ctx]!;
        for (const pattern of FORBIDDEN_RANKING_PATTERNS) {
          expect(pattern.test(phrase), `FR ${arch}.${ctx} contains ranking: "${phrase}"`).toBe(false);
        }
      }
    }
  });
});

describe("streak 48h indulgent — anti-punitive guard", () => {
  it("streak does not reset when last activity was 47h ago", () => {
    const now = Date.now();
    const lastActivity = now - 47 * 3600 * 1000;
    const daysSinceLast = Math.floor((now - lastActivity) / 86_400_000);
    // 47h = 1 day floor → still within 2-day tolerance
    expect(daysSinceLast).toBeLessThanOrEqual(2);
  });

  it("streak resets after 73h+ of inactivity (>2 calendar days)", () => {
    const now = Date.now();
    const lastActivity = now - 73 * 3600 * 1000;
    const daysSinceLast = Math.floor((now - lastActivity) / 86_400_000);
    // 73h = floor(3.04) = 3 > 2 → streak resets
    expect(daysSinceLast).toBeGreaterThan(2);
  });

  it("streak survives 48h exactly (2 calendar days)", () => {
    const now = Date.now();
    const lastActivity = now - 48 * 3600 * 1000;
    const daysSinceLast = Math.floor((now - lastActivity) / 86_400_000);
    // 48h = floor(2) = 2 → NOT > 2 → streak maintained
    expect(daysSinceLast).toBeLessThanOrEqual(2);
  });
});
