// apps/web/src/hooks/useLocalPersonality.ts
"use client";

import { useMemo } from "react";
import type { PersonalityResult } from "@blitzchill/shared";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { computeLocalSignals } from "@/lib/chess-personality/client-signals";
import { classify } from "@/lib/chess-personality/classifier";

/**
 * Compose: localStorage-persisted games → signals → classifier → PersonalityResult.
 * Returns null when no games have been recorded yet.
 */
export function useLocalPersonality(): PersonalityResult | null {
  const games = useLocalGamesStore((s) => s.games);
  return useMemo(() => {
    if (games.length === 0) return null;
    const signals = computeLocalSignals(games);
    return classify(signals);
  }, [games]);
}
