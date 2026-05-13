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

  const sectionHeading: React.CSSProperties = {
    color: "var(--color-cream-50)",
    opacity: 0.5,
    fontSize: "0.7rem",
    fontWeight: 600,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    margin: 0,
  };

  return (
    <div
      style={{
        background: "var(--color-forest-900)",
        border: "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)",
        borderRadius: "8px",
        padding: "1rem 1.1rem",
        marginTop: "1rem",
      }}
    >
      <p style={sectionHeading}>{t("learning")}</p>

      {/* RD Precision */}
      {puzzleRating && (
        <div style={{ marginTop: "1rem", marginBottom: "1rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.35rem",
            }}
          >
            <span style={{ color: "var(--color-cream-50)", opacity: 0.55, fontSize: "0.72rem" }}>
              {t("precision")}
            </span>
            <span
              style={{
                color: "var(--color-amber-500)",
                fontSize: "0.72rem",
                fontWeight: 600,
                fontFamily: "var(--font-mono, monospace)",
              }}
            >
              {rdPrecision}%
            </span>
          </div>
          <div
            style={{
              width: "100%",
              height: "6px",
              background: "color-mix(in srgb, var(--color-cream-50) 10%, transparent)",
              borderRadius: "3px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${rdPrecision}%`,
                background: "var(--color-amber-500)",
                borderRadius: "3px",
                transition: "width 0.5s ease",
              }}
            />
          </div>
          <p
            style={{
              color: "var(--color-cream-50)",
              opacity: 0.4,
              fontSize: "0.7rem",
              margin: "0.35rem 0 0",
            }}
          >
            {t("precisionDesc")}
          </p>
        </div>
      )}

      {/* Activity 7d */}
      {activity.length > 0 && (
        <div style={{ marginBottom: "1rem" }}>
          <p
            style={{
              color: "var(--color-cream-50)",
              opacity: 0.55,
              fontSize: "0.72rem",
              margin: "0 0 0.5rem",
            }}
          >
            {t("activity7d")}
          </p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: "40px" }}>
            {activity.map((day) => {
              const total = day.games + day.puzzles;
              const label = day.date.slice(5);
              return (
                <div
                  key={day.date}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      height: "32px",
                    }}
                  >
                    <ActivityBar
                      value={total}
                      max={maxActivity}
                      color="var(--color-amber-500)"
                    />
                  </div>
                  <span
                    style={{
                      color: "var(--color-cream-50)",
                      opacity: 0.4,
                      fontSize: "9px",
                      fontFamily: "var(--font-mono, monospace)",
                    }}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insight */}
      <p
        style={{
          color: "var(--color-cream-50)",
          opacity: 0.7,
          fontSize: "0.75rem",
          fontStyle: "italic",
          borderLeft: "2px solid color-mix(in srgb, var(--color-amber-500) 40%, transparent)",
          paddingLeft: "0.75rem",
          margin: 0,
        }}
      >
        <span
          style={{ fontStyle: "normal", fontWeight: 600, color: "var(--color-cream-50)", opacity: 0.85 }}
        >
          {t("insightPrefix")}{" "}
        </span>
        {insight}
      </p>
    </div>
  );
}
