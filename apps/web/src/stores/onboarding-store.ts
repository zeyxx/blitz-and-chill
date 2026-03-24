"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface OnboardingState {
  /** Has the user seen the welcome overlay? */
  welcomeSeen: boolean;
  /** Has the user seen the first-game move tip? */
  moveTipSeen: boolean;

  markWelcomeSeen: () => void;
  markMoveTipSeen: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      welcomeSeen: false,
      moveTipSeen: false,

      markWelcomeSeen: () => set({ welcomeSeen: true }),
      markMoveTipSeen: () => set({ moveTipSeen: true }),
    }),
    {
      name: "blitzchill-onboarding",
      version: 1,
    },
  ),
);
