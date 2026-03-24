"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useOnboardingStore } from "@/stores/onboarding-store";

/**
 * Floating tip shown above the board on first game.
 * Explains how to move pieces. Auto-dismisses on click or after 8 seconds.
 */
export default function MoveTip() {
  const t = useTranslations("onboarding");
  const moveTipSeen = useOnboardingStore((s) => s.moveTipSeen);
  const markMoveTipSeen = useOnboardingStore((s) => s.markMoveTipSeen);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => setMounted(true), []);

  // Auto-dismiss after 8s
  useEffect(() => {
    if (!mounted || moveTipSeen) return;
    const timer = setTimeout(() => {
      setVisible(false);
      markMoveTipSeen();
    }, 8000);
    return () => clearTimeout(timer);
  }, [mounted, moveTipSeen, markMoveTipSeen]);

  if (!mounted || moveTipSeen || !visible) return null;

  return (
    <div
      className="absolute top-2 left-1/2 -translate-x-1/2 z-30 bg-accent text-accent-foreground px-4 py-2 rounded-lg shadow-lg text-xs font-medium animate-game-over cursor-pointer"
      onClick={() => { setVisible(false); markMoveTipSeen(); }}
    >
      {t("moveTip")}
      <span className="ml-2 opacity-60">({t("gotIt")})</span>
    </div>
  );
}
