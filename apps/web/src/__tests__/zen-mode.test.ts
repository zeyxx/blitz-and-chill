import { describe, it, expect, beforeEach } from "vitest";
import { usePreferencesStore } from "@/stores/preferences-store";

describe("Zen Mode preference", () => {
  beforeEach(() => {
    usePreferencesStore.getState().reset();
  });

  it("defaults to false", () => {
    expect(usePreferencesStore.getState().zenMode).toBe(false);
  });

  it("can be toggled on", () => {
    usePreferencesStore.getState().setZenMode(true);
    expect(usePreferencesStore.getState().zenMode).toBe(true);
  });

  it("can be toggled off", () => {
    usePreferencesStore.getState().setZenMode(true);
    usePreferencesStore.getState().setZenMode(false);
    expect(usePreferencesStore.getState().zenMode).toBe(false);
  });

  it("resets to false on reset()", () => {
    usePreferencesStore.getState().setZenMode(true);
    usePreferencesStore.getState().reset();
    expect(usePreferencesStore.getState().zenMode).toBe(false);
  });

  it("does not affect other preferences when toggled", () => {
    usePreferencesStore.getState().setSoundEnabled(false);
    usePreferencesStore.getState().setZenMode(true);
    expect(usePreferencesStore.getState().soundEnabled).toBe(false);
    expect(usePreferencesStore.getState().zenMode).toBe(true);
  });
});
