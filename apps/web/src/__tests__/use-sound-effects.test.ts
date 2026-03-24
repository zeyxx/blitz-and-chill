import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useGameStore } from "../stores/game-store";
import { usePreferencesStore } from "../stores/preferences-store";

// Mock sound-manager before importing hook
const mockPlaySound = vi.fn();
vi.mock("@/lib/sounds/sound-manager", () => ({
  playSound: (...args: unknown[]) => mockPlaySound(...args),
}));

import { useSoundEffects } from "../hooks/useSoundEffects";

function makeMoveRecord(san: string, moveNumber = 1) {
  return {
    moveNumber,
    san,
    from: "e2",
    to: "e4",
    fen: `fen-${Date.now()}-${Math.random()}`,
    timeSpentMs: 100,
    timestamp: Date.now(),
  };
}

describe("useSoundEffects", () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    useGameStore.setState({
      mode: "solo",
      stockfishLevel: 3,
      playerColor: "w",
      boardOrientation: "white",
    });
    usePreferencesStore.getState().reset();
    mockPlaySound.mockClear();
  });

  it("plays 'move' sound when a normal move is added", () => {
    renderHook(() => useSoundEffects());

    act(() => {
      useGameStore.setState({
        moves: [makeMoveRecord("e4")],
        isCheck: false,
      });
    });

    expect(mockPlaySound).toHaveBeenCalledWith("move");
  });

  it("plays 'capture' sound when a capture move is added", () => {
    const firstMove = makeMoveRecord("e4");

    // Start with one move so the hook has a baseline
    act(() => {
      useGameStore.setState({ moves: [firstMove] });
    });

    renderHook(() => useSoundEffects());
    mockPlaySound.mockClear();

    act(() => {
      useGameStore.setState({
        moves: [firstMove, makeMoveRecord("exd5")],
        isCheck: false,
      });
    });

    expect(mockPlaySound).toHaveBeenCalledWith("capture");
  });

  it("plays 'check' sound when isCheck is true after a move", () => {
    renderHook(() => useSoundEffects());

    act(() => {
      useGameStore.setState({
        moves: [makeMoveRecord("Bb5+")],
        isCheck: true,
      });
    });

    expect(mockPlaySound).toHaveBeenCalledWith("check");
  });

  it("plays 'castle' sound for castling move", () => {
    renderHook(() => useSoundEffects());

    act(() => {
      useGameStore.setState({
        moves: [makeMoveRecord("O-O")],
        isCheck: false,
      });
    });

    expect(mockPlaySound).toHaveBeenCalledWith("castle");
  });

  it("plays 'gameEnd' sound when game ends", () => {
    renderHook(() => useSoundEffects());

    act(() => {
      useGameStore.setState({ isGameOver: true });
    });

    expect(mockPlaySound).toHaveBeenCalledWith("gameEnd");
  });

  it("does not play 'gameEnd' twice for the same game over", () => {
    // Game already over at mount time
    useGameStore.setState({ isGameOver: true });
    renderHook(() => useSoundEffects());
    mockPlaySound.mockClear();

    // No transition → no new sound
    act(() => {
      useGameStore.setState({ isGameOver: true });
    });

    expect(mockPlaySound).not.toHaveBeenCalledWith("gameEnd");
  });

  it("does not play sound when no new move is added", () => {
    renderHook(() => useSoundEffects());

    act(() => {
      useGameStore.setState({ isThinking: true });
    });

    expect(mockPlaySound).not.toHaveBeenCalled();
  });
});
