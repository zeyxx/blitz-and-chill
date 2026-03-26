"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CoachingMode = "off" | "silent" | "hints";

export interface Preferences {
  // Sound
  soundEnabled: boolean;
  soundVolume: number; // 0–100

  // Board
  boardCoordinates: boolean;
  pieceAnimation: boolean;
  autoQueen: boolean;

  // Gameplay
  confirmResign: boolean;
  coachingMode: CoachingMode;
  zenMode: boolean;
}

interface PreferencesActions {
  setSoundEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;
  setBoardCoordinates: (show: boolean) => void;
  setPieceAnimation: (animate: boolean) => void;
  setAutoQueen: (auto: boolean) => void;
  setConfirmResign: (confirm: boolean) => void;
  setCoachingMode: (mode: CoachingMode) => void;
  setZenMode: (zen: boolean) => void;
  reset: () => void;
}

type PreferencesSlice = Preferences & PreferencesActions;

const DEFAULTS: Preferences = {
  soundEnabled: true,
  soundVolume: 70,
  boardCoordinates: false,
  pieceAnimation: true,
  autoQueen: false,
  confirmResign: true,
  coachingMode: "silent",
  zenMode: false,
};

export const usePreferencesStore = create<PreferencesSlice>()(
  persist(
    (set) => ({
      ...DEFAULTS,

      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
      setSoundVolume: (volume) => set({ soundVolume: Math.max(0, Math.min(100, volume)) }),
      setBoardCoordinates: (show) => set({ boardCoordinates: show }),
      setPieceAnimation: (animate) => set({ pieceAnimation: animate }),
      setAutoQueen: (auto) => set({ autoQueen: auto }),
      setConfirmResign: (confirm) => set({ confirmResign: confirm }),
      setCoachingMode: (mode) => set({ coachingMode: mode }),
      setZenMode: (zen) => set({ zenMode: zen }),
      reset: () => set(DEFAULTS),
    }),
    {
      name: "blitzchill-preferences",
      version: 1,
    },
  ),
);
