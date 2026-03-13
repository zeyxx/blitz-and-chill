"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { TIME_CONTROLS } from "@blitzchill/shared";
import type { TimeControl, PieceColor } from "@blitzchill/shared";

interface GameSetupProps {
  onStart: (config: {
    timeControl: TimeControl;
    timeControlKey: string;
    difficulty: number;
    playerColor: PieceColor;
  }) => void;
  /** Hide AI-specific options in online mode */
  mode?: "solo" | "online";
}

const TC_ENTRIES = Object.entries(TIME_CONTROLS);

export default function GameSetup({ onStart, mode = "solo" }: GameSetupProps) {
  const t = useTranslations("setup");
  const [selectedTC, setSelectedTC] = useState("blitz_5_3");
  const [difficulty, setDifficulty] = useState(3);
  const [playerColor, setPlayerColor] = useState<PieceColor | "random">("w");

  const handleStart = () => {
    const tc = TIME_CONTROLS[selectedTC];
    if (!tc) return;
    const color: PieceColor =
      playerColor === "random"
        ? (Math.random() < 0.5 ? "w" : "b")
        : playerColor;
    onStart({ timeControl: tc, timeControlKey: selectedTC, difficulty, playerColor: color });
  };

  return (
    <div className="max-w-lg mx-auto space-y-8 p-6">
      <h2 className="text-2xl font-bold text-foreground text-center">{t("title")}</h2>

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

      {/* Start Button */}
      <button
        onClick={handleStart}
        className="w-full py-3.5 bg-success hover:bg-success-hover text-white rounded-lg font-semibold text-lg transition-colors"
      >
        {t("startGame")}
      </button>
    </div>
  );
}
