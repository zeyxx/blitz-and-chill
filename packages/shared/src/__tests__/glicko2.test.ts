import { describe, it, expect } from "vitest";
import { calculateGlicko2, type RatingInput, type GameOutcome } from "../rating/glicko2.js";

// Worked example from Glickman's paper (2022)
// Player: r=1500, RD=200, sigma=0.06, tau=0.5
// 3 games: win vs 1400/30, loss vs 1550/100, loss vs 1700/300
// Expected output: r'≈1464.06, RD'≈151.52, sigma'≈0.05999

const PAPER_PLAYER: RatingInput = { rating: 1500, rd: 200, volatility: 0.06 };
const PAPER_OUTCOMES: GameOutcome[] = [
  { opponentRating: 1400, opponentRd: 30, score: 1.0 },
  { opponentRating: 1550, opponentRd: 100, score: 0.0 },
  { opponentRating: 1700, opponentRd: 300, score: 0.0 },
];

describe("Glicko-2 calculateGlicko2", () => {
  // --- Glickman paper reference values ---

  it("matches Glickman paper example: rating", () => {
    const result = calculateGlicko2(PAPER_PLAYER, PAPER_OUTCOMES, 0.5);
    expect(result.rating).toBeCloseTo(1464.06, 0);
  });

  it("matches Glickman paper example: RD", () => {
    const result = calculateGlicko2(PAPER_PLAYER, PAPER_OUTCOMES, 0.5);
    expect(result.rd).toBeCloseTo(151.52, 0);
  });

  it("matches Glickman paper example: volatility", () => {
    const result = calculateGlicko2(PAPER_PLAYER, PAPER_OUTCOMES, 0.5);
    expect(result.volatility).toBeCloseTo(0.05999, 4);
  });

  // --- Single game outcomes ---

  it("win against lower-rated: small rating gain", () => {
    const player: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1300, opponentRd: 100, score: 1.0 },
    ]);
    expect(result.rating).toBeGreaterThan(1500);
    expect(result.rating).toBeLessThan(1520); // Small gain (expected win)
  });

  it("win against higher-rated: large rating gain", () => {
    const player: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1800, opponentRd: 100, score: 1.0 },
    ]);
    expect(result.rating).toBeGreaterThan(1520); // Larger gain (upset)
  });

  it("loss against higher-rated: small rating loss", () => {
    const player: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1800, opponentRd: 100, score: 0.0 },
    ]);
    expect(result.rating).toBeLessThan(1500);
    expect(result.rating).toBeGreaterThan(1480); // Small loss (expected)
  });

  it("loss against lower-rated: large rating loss", () => {
    const player: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1300, opponentRd: 100, score: 0.0 },
    ]);
    expect(result.rating).toBeLessThan(1480); // Larger loss (upset)
  });

  it("draw between equal players: minimal change", () => {
    const player: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1500, opponentRd: 100, score: 0.5 },
    ]);
    expect(Math.abs(result.rating - 1500)).toBeLessThan(2);
  });

  // --- RD behavior ---

  it("high RD player: larger rating swing", () => {
    const uncertain: RatingInput = { rating: 1500, rd: 300, volatility: 0.06 };
    const certain: RatingInput = { rating: 1500, rd: 50, volatility: 0.06 };
    const outcome: GameOutcome[] = [
      { opponentRating: 1600, opponentRd: 100, score: 1.0 },
    ];

    const uncertainResult = calculateGlicko2(uncertain, outcome);
    const certainResult = calculateGlicko2(certain, outcome);

    const uncertainGain = uncertainResult.rating - 1500;
    const certainGain = certainResult.rating - 1500;

    expect(uncertainGain).toBeGreaterThan(certainGain);
  });

  it("RD decreases after a game", () => {
    const player: RatingInput = { rating: 1500, rd: 200, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1500, opponentRd: 100, score: 1.0 },
    ]);
    expect(result.rd).toBeLessThan(200);
  });

  it("RD clamped to MIN_RD (30)", () => {
    // Very certain player plays many games
    const player: RatingInput = { rating: 1500, rd: 31, volatility: 0.01 };
    const outcomes: GameOutcome[] = [];
    for (let i = 0; i < 50; i++) {
      outcomes.push({ opponentRating: 1500, opponentRd: 50, score: 0.5 });
    }
    const result = calculateGlicko2(player, outcomes);
    expect(result.rd).toBeGreaterThanOrEqual(30);
  });

  it("RD clamped to MAX_RD (350)", () => {
    const player: RatingInput = { rating: 1500, rd: 350, volatility: 0.06 };
    // No games — RD would increase but is capped
    const result = calculateGlicko2(player, []);
    expect(result.rd).toBeLessThanOrEqual(350);
  });

  // --- No games (RD decay) ---

  it("no games: rating unchanged, RD increases", () => {
    const player: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const result = calculateGlicko2(player, []);

    expect(result.rating).toBe(1500);
    expect(result.rd).toBeGreaterThan(100);
    expect(result.volatility).toBe(0.06);
  });

  // --- Volatility ---

  it("volatility stays within reasonable bounds after a game", () => {
    const player: RatingInput = { rating: 1500, rd: 200, volatility: 0.06 };
    const result = calculateGlicko2(player, [
      { opponentRating: 1500, opponentRd: 200, score: 1.0 },
    ]);
    expect(result.volatility).toBeGreaterThan(0.01);
    expect(result.volatility).toBeLessThan(0.2);
  });

  // --- Symmetry ---

  it("rating changes are roughly symmetric for equal players", () => {
    const playerA: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };
    const playerB: RatingInput = { rating: 1500, rd: 100, volatility: 0.06 };

    const resultA = calculateGlicko2(playerA, [
      { opponentRating: 1500, opponentRd: 100, score: 1.0 },
    ]);
    const resultB = calculateGlicko2(playerB, [
      { opponentRating: 1500, opponentRd: 100, score: 0.0 },
    ]);

    const gainA = resultA.rating - 1500;
    const lossB = 1500 - resultB.rating;
    // Should be roughly equal (not exactly due to non-linearity)
    expect(Math.abs(gainA - lossB)).toBeLessThan(1);
  });
});
