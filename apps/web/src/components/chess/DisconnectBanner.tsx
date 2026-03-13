"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

interface DisconnectBannerProps {
  gracePeriodMs: number;
}

/**
 * Animated banner showing opponent disconnect with countdown timer.
 * Displays a circular progress indicator + seconds remaining.
 */
export default function DisconnectBanner({ gracePeriodMs }: DisconnectBannerProps) {
  const t = useTranslations("game");
  const totalSeconds = Math.ceil(gracePeriodMs / 1000);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const startRef = useRef(Date.now());

  useEffect(() => {
    startRef.current = Date.now();
    setSecondsLeft(totalSeconds);

    const tick = () => {
      const elapsed = Date.now() - startRef.current;
      const remaining = Math.max(0, Math.ceil((gracePeriodMs - elapsed) / 1000));
      setSecondsLeft(remaining);
    };

    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [gracePeriodMs, totalSeconds]);

  const progress = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div
      role="alert"
      className="flex items-center gap-3 bg-warning/10 border border-warning/30 rounded-lg px-4 py-3"
    >
      {/* Circular countdown */}
      <div className="relative flex-shrink-0 w-10 h-10">
        <svg className="w-10 h-10 -rotate-90" viewBox="0 0 44 44">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-warning/20"
            strokeWidth="3"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-warning transition-all duration-250"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-warning">
          {secondsLeft}
        </span>
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-warning">
          {t("opponentDisconnected")}
        </p>
        <p className="text-xs text-warning/70">
          {t("timeoutIn", { seconds: secondsLeft })}
        </p>
      </div>
    </div>
  );
}
