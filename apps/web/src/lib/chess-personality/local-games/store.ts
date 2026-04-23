// apps/web/src/lib/chess-personality/local-games/store.ts
"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  STORAGE_KEY,
  MAX_GAMES_KEPT,
  type LocalCompletedGame,
  type LocalGamesStoreState,
} from "./types";

interface LocalGamesStore extends LocalGamesStoreState {
  recordGame: (game: LocalCompletedGame) => void;
  clearGames: () => void;
}

export const useLocalGamesStore = create<LocalGamesStore>()(
  persist(
    (set) => ({
      games: [],
      recordGame: (game) =>
        set((state) => {
          const next = [...state.games, game];
          const trimmed =
            next.length > MAX_GAMES_KEPT
              ? next.slice(next.length - MAX_GAMES_KEPT)
              : next;
          return { games: trimmed };
        }),
      clearGames: () => set({ games: [] }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      // Only persist the games array, nothing else
      partialize: (state) => ({ games: state.games }),
    },
  ),
);
