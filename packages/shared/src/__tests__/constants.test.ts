import { describe, it, expect } from "vitest";
import { TIME_CONTROLS, DEFAULT_TIME_CONTROL } from "../constants/time-controls";
import {
  INITIAL_RATING,
  INITIAL_RD,
  INITIAL_VOLATILITY,
  GLICKO2_TAU,
  MATCHMAKING_INITIAL_RANGE,
  MATCHMAKING_MAX_RANGE,
} from "../constants/ratings";
import { SIGNUP_BONUS, DAILY_REWARD, MIN_BET, MAX_BET } from "../constants/wallet";

describe("Time controls", () => {
  const entries = Object.entries(TIME_CONTROLS);

  it("has reasonable number of presets", () => {
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.length).toBeLessThanOrEqual(20);
  });

  it("each preset has required fields", () => {
    for (const [key, tc] of entries) {
      expect(key).toBeTruthy();
      expect(tc.base).toBeGreaterThan(0);
      expect(tc.increment).toBeGreaterThanOrEqual(0);
      expect(tc.label).toBeTruthy();
      expect(["bullet", "blitz", "rapid", "classical"]).toContain(tc.preset);
    }
  });

  it("default time control is defined", () => {
    expect(DEFAULT_TIME_CONTROL).toBeDefined();
    expect(DEFAULT_TIME_CONTROL!.base).toBeGreaterThan(0);
    expect(DEFAULT_TIME_CONTROL!.label).toBeTruthy();
  });

  it("default time control is blitz 5+3", () => {
    expect(DEFAULT_TIME_CONTROL!.base).toBe(300);
    expect(DEFAULT_TIME_CONTROL!.increment).toBe(3);
    expect(DEFAULT_TIME_CONTROL!.preset).toBe("blitz");
  });
});

describe("Rating constants", () => {
  it("initial rating is standard Glicko-2", () => {
    expect(INITIAL_RATING).toBe(1500);
  });

  it("initial RD is standard Glicko-2", () => {
    expect(INITIAL_RD).toBe(350);
  });

  it("volatility is in valid range", () => {
    expect(INITIAL_VOLATILITY).toBeGreaterThan(0);
    expect(INITIAL_VOLATILITY).toBeLessThan(1);
  });

  it("tau is in valid range", () => {
    expect(GLICKO2_TAU).toBeGreaterThan(0);
    expect(GLICKO2_TAU).toBeLessThanOrEqual(1.2);
  });

  it("matchmaking range is sensible", () => {
    expect(MATCHMAKING_INITIAL_RANGE).toBeGreaterThan(0);
    expect(MATCHMAKING_MAX_RANGE).toBeGreaterThan(MATCHMAKING_INITIAL_RANGE);
  });
});

describe("Wallet constants", () => {
  it("signup bonus is positive", () => {
    expect(SIGNUP_BONUS).toBeGreaterThan(0);
  });

  it("daily reward is less than signup bonus", () => {
    expect(DAILY_REWARD).toBeLessThan(SIGNUP_BONUS);
  });

  it("min bet < max bet", () => {
    expect(MIN_BET).toBeLessThan(MAX_BET);
  });

  it("all values are positive integers", () => {
    for (const val of [SIGNUP_BONUS, DAILY_REWARD, MIN_BET, MAX_BET]) {
      expect(val).toBeGreaterThan(0);
      expect(Number.isInteger(val)).toBe(true);
    }
  });
});
