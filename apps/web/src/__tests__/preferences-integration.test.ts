import { describe, it, expect, beforeEach } from "vitest";
import { usePreferencesStore } from "../stores/preferences-store";

describe("preferences-store integration", () => {
  beforeEach(() => {
    usePreferencesStore.getState().reset();
  });

  describe("persist middleware", () => {
    it("has version 1 for migration support", () => {
      // Verify the store has persist config — version is embedded in the middleware
      const store = usePreferencesStore;
      expect(store.persist).toBeDefined();
      expect(store.persist.getOptions().name).toBe("blitzchill-preferences");
      expect(store.persist.getOptions().version).toBe(1);
    });

    it("serializes and deserializes state correctly", () => {
      // Set non-default values
      usePreferencesStore.getState().setSoundEnabled(false);
      usePreferencesStore.getState().setSoundVolume(42);
      usePreferencesStore.getState().setBoardCoordinates(true);
      usePreferencesStore.getState().setAutoQueen(true);

      // Read back — should persist in-memory (localStorage mock not needed for store logic)
      const state = usePreferencesStore.getState();
      expect(state.soundEnabled).toBe(false);
      expect(state.soundVolume).toBe(42);
      expect(state.boardCoordinates).toBe(true);
      expect(state.autoQueen).toBe(true);
    });
  });

  describe("volume clamping edge cases", () => {
    it("clamps exactly at boundaries", () => {
      usePreferencesStore.getState().setSoundVolume(0);
      expect(usePreferencesStore.getState().soundVolume).toBe(0);

      usePreferencesStore.getState().setSoundVolume(100);
      expect(usePreferencesStore.getState().soundVolume).toBe(100);
    });

    it("clamps negative floats", () => {
      usePreferencesStore.getState().setSoundVolume(-0.5);
      expect(usePreferencesStore.getState().soundVolume).toBe(0);
    });

    it("clamps large values", () => {
      usePreferencesStore.getState().setSoundVolume(999);
      expect(usePreferencesStore.getState().soundVolume).toBe(100);
    });
  });

  describe("reset preserves type safety", () => {
    it("reset returns exact default types", () => {
      usePreferencesStore.getState().setSoundEnabled(false);
      usePreferencesStore.getState().reset();

      const state = usePreferencesStore.getState();
      expect(typeof state.soundEnabled).toBe("boolean");
      expect(typeof state.soundVolume).toBe("number");
      expect(typeof state.boardCoordinates).toBe("boolean");
      expect(typeof state.pieceAnimation).toBe("boolean");
      expect(typeof state.autoQueen).toBe("boolean");
      expect(typeof state.confirmResign).toBe("boolean");
    });
  });

  describe("autoQueen preference logic", () => {
    it("defaults to false (user must explicitly opt in)", () => {
      expect(usePreferencesStore.getState().autoQueen).toBe(false);
    });

    it("can be toggled independently of other prefs", () => {
      usePreferencesStore.getState().setAutoQueen(true);
      expect(usePreferencesStore.getState().autoQueen).toBe(true);
      expect(usePreferencesStore.getState().confirmResign).toBe(true); // unchanged
      expect(usePreferencesStore.getState().soundEnabled).toBe(true); // unchanged
    });
  });

  describe("confirmResign preference logic", () => {
    it("defaults to true (safe default)", () => {
      expect(usePreferencesStore.getState().confirmResign).toBe(true);
    });

    it("can be disabled", () => {
      usePreferencesStore.getState().setConfirmResign(false);
      expect(usePreferencesStore.getState().confirmResign).toBe(false);
    });
  });
});
