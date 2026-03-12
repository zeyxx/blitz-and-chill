import { describe, it, expect } from "vitest";
import { themes, themeNames, DEFAULT_THEME } from "../lib/themes/registry";
import type { ThemeColors } from "../lib/themes/registry";

describe("Theme Registry", () => {
  describe("themes structure", () => {
    it("has at least 2 themes", () => {
      expect(themeNames.length).toBeGreaterThanOrEqual(2);
    });

    it("themeNames matches Object.keys(themes)", () => {
      expect(themeNames).toEqual(Object.keys(themes));
    });

    it("DEFAULT_THEME exists in themes", () => {
      expect(themes[DEFAULT_THEME]).toBeDefined();
    });
  });

  describe("each theme", () => {
    const requiredColorKeys: (keyof ThemeColors)[] = [
      "background",
      "foreground",
      "accent",
      "accentForeground",
      "card",
      "cardBorder",
      "muted",
      "chessLight",
      "chessDark",
      "chessHighlight",
    ];

    for (const name of themeNames) {
      describe(`"${name}"`, () => {
        const theme = themes[name];

        it("has a name matching its key", () => {
          expect(theme.name).toBe(name);
        });

        it("has a human-readable label", () => {
          expect(theme.label.length).toBeGreaterThan(0);
        });

        for (const key of requiredColorKeys) {
          it(`has color "${key}"`, () => {
            expect(theme.colors[key]).toBeDefined();
            expect(typeof theme.colors[key]).toBe("string");
            expect(theme.colors[key].length).toBeGreaterThan(0);
          });
        }

        it("has valid hex colors for solid colors", () => {
          const hexKeys: (keyof ThemeColors)[] = [
            "background", "foreground", "accent", "accentForeground",
            "card", "cardBorder", "muted", "chessLight", "chessDark",
          ];
          for (const key of hexKeys) {
            expect(theme.colors[key]).toMatch(/^#[0-9a-fA-F]{6}$/);
          }
        });

        it("has valid rgba for chessHighlight", () => {
          expect(theme.colors.chessHighlight).toMatch(/^rgba\(/);
        });

        it("has distinct background and foreground", () => {
          expect(theme.colors.background).not.toBe(theme.colors.foreground);
        });

        it("has distinct chess square colors", () => {
          expect(theme.colors.chessLight).not.toBe(theme.colors.chessDark);
        });
      });
    }
  });
});
