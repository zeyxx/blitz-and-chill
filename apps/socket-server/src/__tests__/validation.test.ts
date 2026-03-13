import { describe, it, expect } from "vitest";
import {
  isValidTimeControl,
  isValidMoveData,
  isValidGameId,
  isValidChatMessage,
} from "../utils/validation";

describe("isValidTimeControl", () => {
  it("accepts valid time control", () => {
    expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3", preset: "blitz" })).toBe(true);
  });

  it("rejects null", () => {
    expect(isValidTimeControl(null)).toBe(false);
  });

  it("rejects undefined", () => {
    expect(isValidTimeControl(undefined)).toBe(false);
  });

  it("rejects non-object", () => {
    expect(isValidTimeControl("blitz")).toBe(false);
  });

  it("rejects base <= 0", () => {
    expect(isValidTimeControl({ base: 0, increment: 0, label: "0+0", preset: "x" })).toBe(false);
    expect(isValidTimeControl({ base: -1, increment: 0, label: "x", preset: "x" })).toBe(false);
  });

  it("rejects base > 10800 (3 hours)", () => {
    expect(isValidTimeControl({ base: 10801, increment: 0, label: "x", preset: "x" })).toBe(false);
  });

  it("accepts base at boundary (1 and 10800)", () => {
    expect(isValidTimeControl({ base: 1, increment: 0, label: "x", preset: "bullet" })).toBe(true);
    expect(isValidTimeControl({ base: 10800, increment: 0, label: "x", preset: "classical" })).toBe(true);
  });

  it("rejects negative increment", () => {
    expect(isValidTimeControl({ base: 300, increment: -1, label: "x", preset: "x" })).toBe(false);
  });

  it("rejects increment > 180", () => {
    expect(isValidTimeControl({ base: 300, increment: 181, label: "x", preset: "x" })).toBe(false);
  });

  it("accepts increment at boundary (0 and 180)", () => {
    expect(isValidTimeControl({ base: 300, increment: 0, label: "x", preset: "blitz" })).toBe(true);
    expect(isValidTimeControl({ base: 300, increment: 180, label: "x", preset: "blitz" })).toBe(true);
  });

  it("rejects missing label", () => {
    expect(isValidTimeControl({ base: 300, increment: 3, preset: "blitz" })).toBe(false);
  });

  it("rejects missing preset", () => {
    expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3" })).toBe(false);
  });

  it("rejects non-string label", () => {
    expect(isValidTimeControl({ base: 300, increment: 3, label: 5, preset: "blitz" })).toBe(false);
  });

  it("rejects invalid preset", () => {
    expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3", preset: "hacked" })).toBe(false);
    expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3", preset: "" })).toBe(false);
    expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3", preset: "superblitz" })).toBe(false);
  });

  it("accepts all valid presets", () => {
    for (const preset of ["bullet", "blitz", "rapid", "classical"]) {
      expect(isValidTimeControl({ base: 300, increment: 3, label: "x", preset })).toBe(true);
    }
  });
});

describe("isValidMoveData", () => {
  it("accepts valid move", () => {
    expect(isValidMoveData({ from: "e2", to: "e4" })).toBe(true);
  });

  it("accepts move with promotion", () => {
    expect(isValidMoveData({ from: "e7", to: "e8", promotion: "q" })).toBe(true);
  });

  it("accepts all promotion types", () => {
    for (const p of ["q", "r", "b", "n"]) {
      expect(isValidMoveData({ from: "a7", to: "a8", promotion: p })).toBe(true);
    }
  });

  it("rejects invalid promotion type", () => {
    expect(isValidMoveData({ from: "e7", to: "e8", promotion: "k" })).toBe(false);
  });

  it("rejects null", () => {
    expect(isValidMoveData(null)).toBe(false);
  });

  it("rejects non-object", () => {
    expect(isValidMoveData("e2e4")).toBe(false);
  });

  it("rejects invalid from square", () => {
    expect(isValidMoveData({ from: "e9", to: "e4" })).toBe(false);
    expect(isValidMoveData({ from: "i2", to: "e4" })).toBe(false);
    expect(isValidMoveData({ from: "", to: "e4" })).toBe(false);
  });

  it("rejects invalid to square", () => {
    expect(isValidMoveData({ from: "e2", to: "e0" })).toBe(false);
    expect(isValidMoveData({ from: "e2", to: "z4" })).toBe(false);
  });

  it("rejects missing from/to", () => {
    expect(isValidMoveData({ from: "e2" })).toBe(false);
    expect(isValidMoveData({ to: "e4" })).toBe(false);
  });

  it("rejects non-string from/to", () => {
    expect(isValidMoveData({ from: 1, to: "e4" })).toBe(false);
  });
});

describe("isValidGameId", () => {
  it("accepts normal game ID", () => {
    expect(isValidGameId("abc12345")).toBe(true);
  });

  it("rejects empty string", () => {
    expect(isValidGameId("")).toBe(false);
  });

  it("rejects too long string", () => {
    expect(isValidGameId("a".repeat(33))).toBe(false);
  });

  it("accepts max length (32)", () => {
    expect(isValidGameId("a".repeat(32))).toBe(true);
  });

  it("rejects non-string", () => {
    expect(isValidGameId(123)).toBe(false);
    expect(isValidGameId(null)).toBe(false);
    expect(isValidGameId(undefined)).toBe(false);
  });
});

describe("isValidChatMessage", () => {
  it("accepts valid message", () => {
    expect(isValidChatMessage({ text: "Hello!" })).toBe(true);
  });

  it("rejects null", () => {
    expect(isValidChatMessage(null)).toBe(false);
  });

  it("rejects non-object", () => {
    expect(isValidChatMessage("hello")).toBe(false);
  });

  it("rejects empty text", () => {
    expect(isValidChatMessage({ text: "" })).toBe(false);
  });

  it("rejects whitespace-only text", () => {
    expect(isValidChatMessage({ text: "   " })).toBe(false);
  });

  it("rejects text over 200 characters", () => {
    expect(isValidChatMessage({ text: "a".repeat(201) })).toBe(false);
  });

  it("accepts text at max length (200)", () => {
    expect(isValidChatMessage({ text: "a".repeat(200) })).toBe(true);
  });

  it("rejects missing text field", () => {
    expect(isValidChatMessage({ message: "hello" })).toBe(false);
  });

  it("rejects non-string text", () => {
    expect(isValidChatMessage({ text: 123 })).toBe(false);
  });
});
