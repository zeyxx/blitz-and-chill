import { describe, it, expect } from "vitest";
import { BetPlacementSchema, canPlaceBet } from "../validation/bet";
import { MIN_BET, MAX_BET } from "../constants/wallet";

describe("BetPlacementSchema", () => {
  it("accepts valid bet", () => {
    const result = BetPlacementSchema.safeParse({ gameId: "game-123", amount: 50 });
    expect(result.success).toBe(true);
  });

  it("rejects missing gameId", () => {
    const result = BetPlacementSchema.safeParse({ amount: 50 });
    expect(result.success).toBe(false);
  });

  it("rejects empty gameId", () => {
    const result = BetPlacementSchema.safeParse({ gameId: "", amount: 50 });
    expect(result.success).toBe(false);
  });

  it("rejects amount below minimum", () => {
    const result = BetPlacementSchema.safeParse({ gameId: "g1", amount: MIN_BET - 1 });
    expect(result.success).toBe(false);
  });

  it("rejects amount above maximum", () => {
    const result = BetPlacementSchema.safeParse({ gameId: "g1", amount: MAX_BET + 1 });
    expect(result.success).toBe(false);
  });

  it("rejects non-integer amount", () => {
    const result = BetPlacementSchema.safeParse({ gameId: "g1", amount: 50.5 });
    expect(result.success).toBe(false);
  });

  it("accepts boundary values", () => {
    expect(BetPlacementSchema.safeParse({ gameId: "g1", amount: MIN_BET }).success).toBe(true);
    expect(BetPlacementSchema.safeParse({ gameId: "g1", amount: MAX_BET }).success).toBe(true);
  });
});

describe("canPlaceBet", () => {
  it("allows valid bet within balance", () => {
    const result = canPlaceBet(1000, 100);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("rejects bet exceeding balance", () => {
    const result = canPlaceBet(50, 100);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Insufficient");
  });

  it("rejects bet below minimum", () => {
    const result = canPlaceBet(1000, MIN_BET - 1);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Minimum");
  });

  it("rejects bet above maximum", () => {
    const result = canPlaceBet(10000, MAX_BET + 1);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Maximum");
  });

  it("rejects non-integer bet", () => {
    const result = canPlaceBet(1000, 50.5);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("whole number");
  });

  it("allows exact balance bet", () => {
    const result = canPlaceBet(100, 100);
    expect(result.valid).toBe(true);
  });

  it("allows minimum bet", () => {
    const result = canPlaceBet(1000, MIN_BET);
    expect(result.valid).toBe(true);
  });

  it("allows maximum bet", () => {
    const result = canPlaceBet(10000, MAX_BET);
    expect(result.valid).toBe(true);
  });
});
