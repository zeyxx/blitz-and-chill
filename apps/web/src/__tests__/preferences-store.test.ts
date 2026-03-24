import { describe, it, expect, beforeEach } from "vitest";
import { usePreferencesStore } from "../stores/preferences-store";

describe("preferences-store", () => {
  beforeEach(() => {
    usePreferencesStore.getState().reset();
  });

  describe("initial state", () => {
    it("starts with correct defaults", () => {
      const state = usePreferencesStore.getState();
      expect(state.soundEnabled).toBe(true);
      expect(state.soundVolume).toBe(70);
      expect(state.boardCoordinates).toBe(false);
      expect(state.pieceAnimation).toBe(true);
      expect(state.autoQueen).toBe(false);
      expect(state.confirmResign).toBe(true);
    });
  });

  describe("sound", () => {
    it("toggles sound enabled", () => {
      usePreferencesStore.getState().setSoundEnabled(false);
      expect(usePreferencesStore.getState().soundEnabled).toBe(false);
      usePreferencesStore.getState().setSoundEnabled(true);
      expect(usePreferencesStore.getState().soundEnabled).toBe(true);
    });

    it("sets volume within bounds", () => {
      usePreferencesStore.getState().setSoundVolume(50);
      expect(usePreferencesStore.getState().soundVolume).toBe(50);
    });

    it("clamps volume to 0", () => {
      usePreferencesStore.getState().setSoundVolume(-10);
      expect(usePreferencesStore.getState().soundVolume).toBe(0);
    });

    it("clamps volume to 100", () => {
      usePreferencesStore.getState().setSoundVolume(150);
      expect(usePreferencesStore.getState().soundVolume).toBe(100);
    });
  });

  describe("board", () => {
    it("toggles board coordinates", () => {
      usePreferencesStore.getState().setBoardCoordinates(true);
      expect(usePreferencesStore.getState().boardCoordinates).toBe(true);
    });

    it("toggles piece animation", () => {
      usePreferencesStore.getState().setPieceAnimation(false);
      expect(usePreferencesStore.getState().pieceAnimation).toBe(false);
    });
  });

  describe("gameplay", () => {
    it("toggles auto-queen", () => {
      usePreferencesStore.getState().setAutoQueen(true);
      expect(usePreferencesStore.getState().autoQueen).toBe(true);
    });

    it("toggles confirm resign", () => {
      usePreferencesStore.getState().setConfirmResign(false);
      expect(usePreferencesStore.getState().confirmResign).toBe(false);
    });
  });

  describe("reset", () => {
    it("resets all preferences to defaults", () => {
      usePreferencesStore.getState().setSoundEnabled(false);
      usePreferencesStore.getState().setSoundVolume(30);
      usePreferencesStore.getState().setBoardCoordinates(true);
      usePreferencesStore.getState().setPieceAnimation(false);
      usePreferencesStore.getState().setAutoQueen(true);
      usePreferencesStore.getState().setConfirmResign(false);

      usePreferencesStore.getState().reset();

      const state = usePreferencesStore.getState();
      expect(state.soundEnabled).toBe(true);
      expect(state.soundVolume).toBe(70);
      expect(state.boardCoordinates).toBe(false);
      expect(state.pieceAnimation).toBe(true);
      expect(state.autoQueen).toBe(false);
      expect(state.confirmResign).toBe(true);
    });
  });
});
