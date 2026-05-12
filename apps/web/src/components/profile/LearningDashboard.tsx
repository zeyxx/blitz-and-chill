"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

interface ActivityDay {
  date: string;
  games: number;
  puzzles: number;
  puzzlesSolved: number;
}

interface PuzzleRatingData {
  rating: number;
  rd: number;
  puzzlesSolved: number;
  currentStreak: number;
}

interface ActivityStreak {
  currentStreak: number;
}

function ActivityBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max === 0 ? 0 : Math.min(100, (value / max) * 100);
  return (
    <div
      style={{
        width: "100%",
        height: pct > 0 ? `${Math.max(4, pct * 0.6)}px` : "2px",
        background: pct > 0 ? color : "color-mix(in srgb, currentColor 12%, transparent)",
        borderRadius: "2px",
        transition: "height 0.3s ease",
      }}
    />
  );
}

export function LearningDashboard({
  puzzleRating,
  activityStreak,
}: {
  puzzleRating: PuzzleRatingData | null;
  activityStreak: ActivityStreak;
}) {
  const t = useTranslations("profile");
  const [activity, setActivity] = useState<ActivityDay[]>([]);

  useEffect(() => {
    fetch("/api/profile/activity")
      .then((r) => r.json())
      .then((d: { activity?: ActivityDay[] }) => { if (d.activity) setActivity(d.activity); })
      .catch(() => {});
  }, []);

  const rdPrecision = puzzleRating
    ? Math.round(Math.max(0, (1 - puzzleRating.rd / 350) * 100))
    : 0;

  const weeklyPuzzles = activity.reduce((s, d) => s + d.puzzlesSolved, 0);

  const insight = (() => {
    if (activityStreak.currentStreak >= 5) return t("insightStreakGood", { n: activityStreak.currentStreak });
    if (rdPrecision >= 30 && puzzleRating) return t("insightRdGood", { pct: rdPrecision });
    if (weeklyPuzzles >= 5) return t("insightSolvedGood", { n: weeklyPuzzles });
    return t("insightDefault");
  })();

  const maxActivity = Math.max(1, ...activity.map((d) => d.games + d.puzzles));

  return (
    <div className="bg-card border border-card-border rounded-xl p-4 mt-6">
      <h2 className="text-sm font-medium text-muted mb-4">{t("learning")}</h2>

      {/* RD Precision */}
      {puzzleRating && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-muted">{t("precision")}</span>
            <span className="text-xs font-semibold text-accent">{rdPrecision}%</span>
          </div>
          <div className="w-full h-2 bg-card-border rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all duration-500"
              style={{ width: `${rdPrecision}%` }}
            />
          </div>
          <p className="text-xs text-muted mt-1 opacity-60">{t("precisionDesc")}</p>
        </div>
      )}

      {/* Activity 7d */}
      {activity.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-muted mb-2">{t("activity7d")}</p>
          <div className="flex items-end gap-1" style={{ height: "40px" }}>
            {activity.map((day) => {
              const total = day.games + day.puzzles;
              const label = day.date.slice(5);
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-0.5">
                  <div className="w-full flex flex-col justify-end" style={{ height: "32px" }}>
                    <ActivityBar
                      value={total}
                      max={maxActivity}
                      color="var(--color-accent, #f59e0b)"
                    />
                  </div>
                  <span className="text-[9px] text-muted opacity-50">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insight */}
      <p className="text-xs italic text-muted border-l-2 border-accent/30 pl-3">
        <span className="not-italic font-medium">{t("insightPrefix")} </span>
        {insight}
      </p>
    </div>
  );
}
