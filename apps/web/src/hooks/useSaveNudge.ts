"use client";

import { useState, useCallback } from "react";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { useSession } from "@/hooks/useSession";

const SAVE_NUDGE_KEY = "bc_save_nudge_dismissed";
const NUDGE_THRESHOLD = 3;

/** Shows a non-blocking "save your games?" nudge after 3 anonymous games. */
export function useSaveNudge() {
  const games = useLocalGamesStore((s) => s.games);
  const { data: session } = useSession();
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && !!localStorage.getItem(SAVE_NUDGE_KEY),
  );

  const show = games.length >= NUDGE_THRESHOLD && !session && !dismissed;

  const dismiss = useCallback(() => {
    if (typeof window !== "undefined") localStorage.setItem(SAVE_NUDGE_KEY, "1");
    setDismissed(true);
  }, []);

  return { show, dismiss };
}
