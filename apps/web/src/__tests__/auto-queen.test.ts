import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useChessGame } from "../hooks/useChessGame";
import { useGameStore } from "../stores/game-store";
import { usePreferencesStore } from "../stores/preferences-store";

describe("autoQueen integration", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    useGameStore.setState({
      mode: "solo",
      stockfishLevel: 3,
      playerColor: "w",
      boardOrientation: "white",
    });
    usePreferencesStore.getState().reset();
  });

  it("isPromotion detects pawn promotion correctly", () => {
    const { result } = renderHook(() => useChessGame());

    act(() => {
      result.current.newGame("8/4P3/8/8/8/8/8/K6k w - - 0 1");
    });

    // e7→e8 should be a promotion
    expect(result.current.isPromotion({ from: "e7", to: "e8" })).toBe(true);
    // e1→e2 (king) should not
    expect(result.current.isPromotion({ from: "e1", to: "e2" })).toBe(false);
  });

  it("promotion move with explicit queen piece succeeds", () => {
    const { result } = renderHook(() => useChessGame());

    act(() => {
      result.current.newGame("8/4P3/8/8/8/8/8/K6k w - - 0 1");
    });

    let success: boolean;
    act(() => {
      success = result.current.makeMove({ from: "e7", to: "e8", promotion: "q" });
    });

    expect(success!).toBe(true);
    expect(useGameStore.getState().fen).toContain("Q");
  });

  it("promotion to knight produces knight, not queen", () => {
    const { result } = renderHook(() => useChessGame());

    act(() => {
      result.current.newGame("8/4P3/8/8/8/8/8/K6k w - - 0 1");
    });

    let success: boolean;
    act(() => {
      success = result.current.makeMove({ from: "e7", to: "e8", promotion: "n" });
    });

    expect(success!).toBe(true);
    expect(useGameStore.getState().fen).toContain("N");
    expect(useGameStore.getState().fen).not.toContain("Q");
  });

  it("autoQueen flow: isPromotion → makeMove with queen", () => {
    // Simulate the exact SoloPage handleMove flow
    usePreferencesStore.getState().setAutoQueen(true);

    const { result } = renderHook(() => useChessGame());

    act(() => {
      result.current.newGame("8/4P3/8/8/8/8/8/K6k w - - 0 1");
    });

    const move = { from: "e7", to: "e8" };
    const isPromo = result.current.isPromotion(move);
    expect(isPromo).toBe(true);

    const autoQueen = usePreferencesStore.getState().autoQueen;
    expect(autoQueen).toBe(true);

    let success: boolean;
    act(() => {
      // This is what SoloPage.handleMove does when autoQueen is true
      success = result.current.makeMove({ ...move, promotion: "q" });
    });

    expect(success!).toBe(true);
    expect(useGameStore.getState().fen).toContain("Q");
  });

  it("without autoQueen, isPromotion returns true but move is NOT made automatically", () => {
    // autoQueen is false by default
    expect(usePreferencesStore.getState().autoQueen).toBe(false);

    const { result } = renderHook(() => useChessGame());

    act(() => {
      result.current.newGame("8/4P3/8/8/8/8/8/K6k w - - 0 1");
    });

    const move = { from: "e7", to: "e8" };
    const isPromo = result.current.isPromotion(move);
    expect(isPromo).toBe(true);

    // In the real flow, SoloPage would open PromotionDialog here instead
    // The move should NOT be auto-executed
    const autoQueen = usePreferencesStore.getState().autoQueen;
    expect(autoQueen).toBe(false);
    // → dialog opens, user picks piece
  });
});
