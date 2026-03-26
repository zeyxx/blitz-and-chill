"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { TIME_CONTROLS } from "@blitzchill/shared";
import { usePreferencesStore } from "@/stores/preferences-store";
import type { TimeControl, PieceColor } from "@blitzchill/shared";

export interface GameSetupConfig {
  timeControl: TimeControl;
  timeControlKey: string;
  difficulty: number;
  playerColor: PieceColor;
}

interface GameSetupProps {
  onStart: (config: GameSetupConfig) => void;
  /** Optional secondary action (e.g., "Create Challenge Link") */
  onSecondaryAction?: (config: GameSetupConfig) => void;
  /** Custom label for the primary submit button */
  submitLabel?: string;
  /** Custom label for the secondary action button */
  secondaryLabel?: string;
  /** Hide AI-specific options in online mode */
  mode?: "solo" | "online";
  /** Description text below the title */
  description?: string;
}

const TC_ENTRIES = Object.entries(TIME_CONTROLS);

/** Estimated Stockfish ELO by difficulty level (1-10) */
const ESTIMATED_RATINGS: Record<number, number> = {
  1: 400, 2: 600, 3: 800, 4: 1000, 5: 1200,
  6: 1500, 7: 1800, 8: 2100, 9: 2400, 10: 2800,
};

export default function GameSetup({
  onStart,
  onSecondaryAction,
  submitLabel,
  secondaryLabel,
  mode = "solo",
  description,
}: GameSetupProps) {
  const t = useTranslations("setup");
  const [selectedTC, setSelectedTC] = useState("blitz_5_3");
  const [difficulty, setDifficulty] = useState(3);
  const [playerColor, setPlayerColor] = useState<PieceColor | "random">("w");
  const zenMode = usePreferencesStore((s) => s.zenMode);

  const getConfig = (): GameSetupConfig | null => {
    const tc = TIME_CONTROLS[selectedTC];
    if (!tc) return null;
    const color: PieceColor =
      playerColor === "random"
        ? (Math.random() < 0.5 ? "w" : "b")
        : playerColor;
    return { timeControl: tc, timeControlKey: selectedTC, difficulty, playerColor: color };
  };

  const handleStart = () => {
    const config = getConfig();
    if (config) onStart(config);
  };

  const handleSecondary = () => {
    const config = getConfig();
    if (config) onSecondaryAction?.(config);
  };

  return (
    <div className="max-w-lg mx-auto space-y-8 p-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground">{t("title")}</h2>
        {description && <p className="text-sm text-muted mt-1">{description}</p>}
      </div>

      {/* Time Control */}
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-muted uppercase tracking-wider">
          {t("timeControl")}
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {TC_ENTRIES.map(([key, tc]) => (
            <button
              key={key}
              onClick={() => setSelectedTC(key)}
              className={`py-2.5 px-2 rounded-lg text-sm font-medium transition-all border ${
                selectedTC === key
                  ? "bg-accent text-accent-foreground border-accent shadow-lg"
                  : "bg-card border-card-border text-foreground hover:border-muted"
              }`}
            >
              <div className="font-semibold">{tc.label.split(" ")[0]}</div>
              <div className="text-xs opacity-70">{tc.preset}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Difficulty (solo only) */}
      {mode === "solo" && (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted uppercase tracking-wider">
            {t("aiDifficulty")}
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted">{t("level", { level: difficulty })}</span>
              <span className="text-foreground font-medium">
                {t(`difficulty.${difficulty}`)}
                {!zenMode && (
                  <span className="text-muted font-normal ml-2 text-xs">
                    {t("estimatedRating", { rating: ESTIMATED_RATINGS[difficulty] ?? 800 })}
                  </span>
                )}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={difficulty}
              onChange={(e) => setDifficulty(parseInt(e.target.value, 10))}
              className="w-full accent-accent cursor-pointer"
            />
            <div className="flex justify-between text-xs text-muted">
              <span>{t("beginner")}</span>
              <span>{t("maximum")}</span>
            </div>
          </div>
        </section>
      )}

      {/* Player Color (solo only — online assigns colors automatically) */}
      {mode === "solo" && (
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted uppercase tracking-wider">
            {t("playAs")}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {([
              { value: "w" as const, label: t("white"), icon: "\u2654" },
              { value: "b" as const, label: t("black"), icon: "\u265A" },
              { value: "random" as const, label: t("random"), icon: "\uD83C\uDFB2" },
            ]).map(({ value, label, icon }) => (
              <button
                key={value}
                onClick={() => setPlayerColor(value)}
                className={`py-3 rounded-lg text-sm font-medium transition-all border ${
                  playerColor === value
                    ? "bg-accent text-accent-foreground border-accent"
                    : "bg-card border-card-border text-foreground hover:border-muted"
                }`}
              >
                <div className="text-2xl mb-1">{icon}</div>
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Primary Action */}
      <button
        onClick={handleStart}
        className="w-full py-3.5 bg-success hover:bg-success-hover text-white rounded-lg font-semibold text-lg transition-colors"
      >
        {submitLabel ?? t("startGame")}
      </button>

      {/* Secondary Action */}
      {onSecondaryAction && secondaryLabel && (
        <>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-sm text-muted">{t("or") ?? "or"}</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          <button
            onClick={handleSecondary}
            className="w-full py-3 px-4 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-surface transition-colors"
          >
            {secondaryLabel}
          </button>
        </>
      )}
    </div>
  );
}
