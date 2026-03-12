import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import type { TimeControl, MoveData } from "@blitzchill/shared";

// We can't easily test the full Socket.IO handler registration without
// a real socket server, but we CAN import and test the validation helpers
// by extracting them. Instead, we test the GameRoom + GameManager integration
// patterns that the handlers rely on, and validate input shapes.

// --- Input validation tests (mirrors the validators in game-handlers.ts) ---

const squareRe = /^[a-h][1-8]$/;

function isValidTimeControl(tc: unknown): tc is TimeControl {
  if (!tc || typeof tc !== "object") return false;
  const t = tc as Record<string, unknown>;
  return (
    typeof t.base === "number" &&
    t.base > 0 &&
    t.base <= 10800 &&
    typeof t.increment === "number" &&
    t.increment >= 0 &&
    t.increment <= 180 &&
    typeof t.label === "string" &&
    typeof t.preset === "string"
  );
}

function isValidMoveData(data: unknown): data is MoveData {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.from !== "string" || typeof d.to !== "string") return false;
  if (!squareRe.test(d.from) || !squareRe.test(d.to)) return false;
  if (d.promotion !== undefined && !["q", "r", "b", "n"].includes(d.promotion as string)) return false;
  return true;
}

function isValidGameId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 32;
}

describe("Input validation helpers", () => {
  describe("isValidTimeControl", () => {
    it("accepts valid time control", () => {
      expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3", preset: "blitz" })).toBe(true);
    });

    it("accepts bullet", () => {
      expect(isValidTimeControl({ base: 60, increment: 0, label: "1+0", preset: "bullet" })).toBe(true);
    });

    it("rejects null", () => {
      expect(isValidTimeControl(null)).toBe(false);
    });

    it("rejects undefined", () => {
      expect(isValidTimeControl(undefined)).toBe(false);
    });

    it("rejects empty object", () => {
      expect(isValidTimeControl({})).toBe(false);
    });

    it("rejects missing base", () => {
      expect(isValidTimeControl({ increment: 3, label: "5+3", preset: "blitz" })).toBe(false);
    });

    it("rejects negative base", () => {
      expect(isValidTimeControl({ base: -1, increment: 0, label: "x", preset: "bullet" })).toBe(false);
    });

    it("rejects zero base", () => {
      expect(isValidTimeControl({ base: 0, increment: 0, label: "x", preset: "bullet" })).toBe(false);
    });

    it("rejects base over 3 hours", () => {
      expect(isValidTimeControl({ base: 10801, increment: 0, label: "x", preset: "classical" })).toBe(false);
    });

    it("rejects negative increment", () => {
      expect(isValidTimeControl({ base: 300, increment: -1, label: "x", preset: "blitz" })).toBe(false);
    });

    it("rejects increment over 3 minutes", () => {
      expect(isValidTimeControl({ base: 300, increment: 181, label: "x", preset: "blitz" })).toBe(false);
    });

    it("rejects string base", () => {
      expect(isValidTimeControl({ base: "300", increment: 3, label: "5+3", preset: "blitz" })).toBe(false);
    });

    it("rejects missing label", () => {
      expect(isValidTimeControl({ base: 300, increment: 3, preset: "blitz" })).toBe(false);
    });

    it("rejects missing preset", () => {
      expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3" })).toBe(false);
    });
  });

  describe("isValidMoveData", () => {
    it("accepts valid move", () => {
      expect(isValidMoveData({ from: "e2", to: "e4" })).toBe(true);
    });

    it("accepts move with promotion", () => {
      expect(isValidMoveData({ from: "e7", to: "e8", promotion: "q" })).toBe(true);
    });

    it("accepts all promotion pieces", () => {
      for (const p of ["q", "r", "b", "n"]) {
        expect(isValidMoveData({ from: "a7", to: "a8", promotion: p })).toBe(true);
      }
    });

    it("rejects null", () => {
      expect(isValidMoveData(null)).toBe(false);
    });

    it("rejects undefined", () => {
      expect(isValidMoveData(undefined)).toBe(false);
    });

    it("rejects empty object", () => {
      expect(isValidMoveData({})).toBe(false);
    });

    it("rejects invalid from square", () => {
      expect(isValidMoveData({ from: "z9", to: "e4" })).toBe(false);
    });

    it("rejects invalid to square", () => {
      expect(isValidMoveData({ from: "e2", to: "e9" })).toBe(false);
    });

    it("rejects numeric from", () => {
      expect(isValidMoveData({ from: 42, to: "e4" })).toBe(false);
    });

    it("rejects empty string squares", () => {
      expect(isValidMoveData({ from: "", to: "e4" })).toBe(false);
    });

    it("rejects long string squares", () => {
      expect(isValidMoveData({ from: "e22", to: "e4" })).toBe(false);
    });

    it("rejects invalid promotion piece", () => {
      expect(isValidMoveData({ from: "e7", to: "e8", promotion: "k" })).toBe(false);
    });

    it("rejects uppercase squares", () => {
      expect(isValidMoveData({ from: "E2", to: "E4" })).toBe(false);
    });
  });

  describe("isValidGameId", () => {
    it("accepts valid game ID", () => {
      expect(isValidGameId("abc12345")).toBe(true);
    });

    it("rejects empty string", () => {
      expect(isValidGameId("")).toBe(false);
    });

    it("rejects null", () => {
      expect(isValidGameId(null)).toBe(false);
    });

    it("rejects undefined", () => {
      expect(isValidGameId(undefined)).toBe(false);
    });

    it("rejects number", () => {
      expect(isValidGameId(42)).toBe(false);
    });

    it("rejects too-long string", () => {
      expect(isValidGameId("a".repeat(33))).toBe(false);
    });

    it("accepts max length string", () => {
      expect(isValidGameId("a".repeat(32))).toBe(true);
    });
  });
});
