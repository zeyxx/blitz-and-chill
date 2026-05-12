// apps/web/src/hooks/useLocalPersonality.ts
"use client";

import { useMemo, useEffect, useRef } from "react";
import type { PersonalityResult } from "@blitzchill/shared";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { computeLocalSignals } from "@/lib/chess-personality/client-signals";
import { classify } from "@/lib/chess-personality/classifier";
import { trackEvent } from "@/lib/analytics/track";

const REVEAL_THRESHOLD = 0.618; // φ⁻¹
const REVEAL_FLAG_KEY = "bc_personality_revealed";

/**
 * Compose: localStorage-persisted games → signals → classifier → PersonalityResult.
 * Returns null when no games have been recorded yet.
 *
 * Side-effect: fires `personality_revealed` analytics event ONCE per browser
 * when confidence first crosses φ⁻¹.
 */
export function useLocalPersonality(): PersonalityResult | null {
  const games = useLocalGamesStore((s) => s.games);
  const fired = useRef(false);

  const result = useMemo(() => {
    if (games.length === 0) return null;
    const signals = computeLocalSignals(games);
    return classify(signals);
  }, [games]);

  useEffect(() => {
    if (fired.current || !result) return;
    if (result.confidence < REVEAL_THRESHOLD) return;
    if (typeof window === "undefined") return;
    if (localStorage.getItem(REVEAL_FLAG_KEY) === "1") {
      fired.current = true;
      return;
    }
    localStorage.setItem(REVEAL_FLAG_KEY, "1");
    fired.current = true;
    trackEvent("personality_revealed", { archetype: result.archetype.id });
  }, [result]);

  return result;
}
