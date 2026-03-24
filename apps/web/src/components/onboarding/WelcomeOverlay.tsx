"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useOnboardingStore } from "@/stores/onboarding-store";
import { Modal, Button } from "@/components/ui";

/**
 * Welcome overlay shown on first visit.
 * Two modes of play explained, then dismissed permanently.
 */
export default function WelcomeOverlay() {
  const t = useTranslations("onboarding");
  const welcomeSeen = useOnboardingStore((s) => s.welcomeSeen);
  const markWelcomeSeen = useOnboardingStore((s) => s.markWelcomeSeen);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted || welcomeSeen) return null;

  return (
    <Modal open onClose={markWelcomeSeen} className="w-full max-w-md text-center space-y-6 animate-game-over">
      <div>
        <h2 className="text-2xl font-bold text-foreground">{t("welcomeTitle")}</h2>
        <p className="text-muted text-sm mt-1">{t("welcomeSubtitle")}</p>
      </div>

      <div className="space-y-3 text-left">
        {/* Solo */}
        <div className="flex items-start gap-3 bg-background/50 rounded-lg p-3">
          <span className="text-2xl">{"\u2654"}</span>
          <div>
            <div className="text-sm font-medium text-foreground">Solo vs AI</div>
            <p className="text-xs text-muted">{t("soloDescription")}</p>
          </div>
        </div>

        {/* Online */}
        <div className="flex items-start gap-3 bg-background/50 rounded-lg p-3">
          <span className="text-2xl">{"\u2694\uFE0F"}</span>
          <div>
            <div className="text-sm font-medium text-foreground">Online</div>
            <p className="text-xs text-muted">{t("onlineDescription")}</p>
          </div>
        </div>
      </div>

      <Button variant="primary" className="w-full" onClick={markWelcomeSeen}>
        {t("getStarted")}
      </Button>
    </Modal>
  );
}
