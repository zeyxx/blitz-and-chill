import { describe, it, expect, beforeEach } from "vitest";
import { useGameStore } from "@/stores/game-store";

describe("game-store illegal-move counter", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
  });

  it("starts at zero", () => {
    expect(useGameStore.getState().illegalMoveAttempts).toBe(0);
  });

  it("increments on each recorded illegal attempt", () => {
    useGameStore.getState().recordIllegalMove();
    useGameStore.getState().recordIllegalMove();
    expect(useGameStore.getState().illegalMoveAttempts).toBe(2);
  });

  it("resets to zero on resetGame", () => {
    useGameStore.getState().recordIllegalMove();
    useGameStore.getState().recordIllegalMove();
    useGameStore.getState().resetGame();
    expect(useGameStore.getState().illegalMoveAttempts).toBe(0);
  });
});
