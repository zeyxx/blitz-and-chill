"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Chessboard } from "react-chessboard";
import { usePuzzle } from "@/hooks/usePuzzle";

interface PuzzleData {
  id: string;
  fen: string;
  moves: string;
  rating: number;
  themes: string;
}

const THEMES = [
  "mateIn1", "mateIn2", "mateIn3",
  "fork", "pin", "skewer", "discoveredAttack",
  "backRankMate", "endgame", "opening", "middlegame",
  "advantage", "crushing", "equality",
];

function fetchTrainPuzzles(theme?: string): Promise<PuzzleData[]> {
  const url = theme
    ? `/api/puzzles/train?theme=${encodeURIComponent(theme)}&limit=5`
    : `/api/puzzles/train?limit=5`;
  return fetch(url)
    .then((r) => r.json())
    .then((d: { puzzles?: PuzzleData[] }) => d.puzzles ?? []);
}

export default function PuzzlesTrainPage() {
  const t = useTranslations("puzzles");
  const [selectedTheme, setSelectedTheme] = useState<string>("");
  const [queue, setQueue] = useState<PuzzleData[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [solved, setSolved] = useState(0);
  const [failed, setFailed] = useState(0);

  const currentPuzzle = queue[queueIndex] ?? null;
  const { fen, status, boardOrientation, handleMove, attemptResult } = usePuzzle(currentPuzzle);

  const loadQueue = useCallback((theme: string) => {
    setLoading(true);
    setQueueIndex(0);
    setSolved(0);
    setFailed(0);
    fetchTrainPuzzles(theme || undefined)
      .then(setQueue)
      .catch(() => setQueue([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadQueue(""); }, [loadQueue]);

  useEffect(() => {
    if (status === "solved") setSolved((n) => n + 1);
    if (status === "failed") setFailed((n) => n + 1);
  }, [status]);

  const handleNext = useCallback(() => {
    if (queueIndex + 1 < queue.length) {
      setQueueIndex((i) => i + 1);
    } else {
      loadQueue(selectedTheme);
    }
  }, [queueIndex, queue.length, selectedTheme, loadQueue]);

  const onDrop = useCallback(
    ({ sourceSquare, targetSquare, piece }: { piece: { pieceType: string }; sourceSquare: string; targetSquare: string | null }): boolean => {
      if (!targetSquare) return false;
      const pt = piece.pieceType;
      const promotion = pt.length > 1 ? pt[1]?.toLowerCase() : undefined;
      return handleMove(sourceSquare, targetSquare, promotion);
    },
    [handleMove],
  );

  const isDone = status === "solved" || status === "failed";
  const statusLabel =
    status === "solved" ? t("solved") :
    status === "failed" ? t("failed") :
    status === "correct" ? t("correct") :
    loading ? t("loading") :
    !currentPuzzle ? t("noData") :
    t("findBestMove");

  const statusColor =
    status === "solved" ? "var(--color-amber-500)" :
    status === "correct" ? "var(--color-amber-500)" :
    "var(--color-cream-50)";

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center p-4 gap-5"
      style={{ background: "var(--color-forest-950)" }}
    >
      <h1
        className="t-heading"
        style={{ color: "var(--color-cream-50)", fontSize: "clamp(1.25rem, 3vw, 1.75rem)" }}
      >
        {t("train")}
      </h1>

      {/* Theme selector */}
      <select
        value={selectedTheme}
        onChange={(e) => { setSelectedTheme(e.target.value); loadQueue(e.target.value); }}
        style={{
          background: "var(--color-forest-900)",
          color: "var(--color-cream-50)",
          border: "1px solid color-mix(in srgb, var(--color-cream-50) 20%, transparent)",
          borderRadius: "4px",
          padding: "0.4rem 0.75rem",
          fontSize: "0.875rem",
          cursor: "pointer",
        }}
      >
        <option value="">{t("themes")}</option>
        {THEMES.map((th) => (
          <option key={th} value={th}>{th}</option>
        ))}
      </select>

      {/* Score */}
      <div style={{ display: "flex", gap: "1.5rem", fontSize: "0.875rem" }}>
        <span style={{ color: "var(--color-amber-500)" }}>✓ {solved}</span>
        <span style={{ color: "color-mix(in srgb, var(--color-cream-50) 50%, transparent)" }}>✗ {failed}</span>
        <span style={{ color: "color-mix(in srgb, var(--color-cream-50) 40%, transparent)" }}>
          {queueIndex + 1}/{queue.length || "—"}
        </span>
      </div>

      {/* Board */}
      <div style={{ width: "min(90vw, 520px)", aspectRatio: "1" }}>
        {fen ? (
          <Chessboard
            options={{
              position: fen,
              boardOrientation,
              onPieceDrop: onDrop,
              boardStyle: { borderRadius: "4px", boxShadow: "0 4px 32px rgba(0,0,0,0.5)" },
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              aspectRatio: "1",
              background: "var(--color-forest-900)",
              borderRadius: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <p style={{ color: "var(--color-cream-50)", opacity: 0.5 }}>{t("loading")}</p>
          </div>
        )}
      </div>

      {/* Status */}
      <p className="t-tagline" style={{ color: statusColor, minHeight: "1.5rem", textAlign: "center" }}>
        {statusLabel}
      </p>

      {/* Rating info + next */}
      {currentPuzzle && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ display: "flex", gap: "1.5rem", fontSize: "0.8rem", color: "var(--color-cream-50)", opacity: 0.5 }}>
            <span>{t("rating")}: {currentPuzzle.rating}</span>
            {attemptResult && (
              <span>
                {t("yourRating")}: {attemptResult.newRating}{" "}
                <span style={{ color: attemptResult.ratingChange >= 0 ? "var(--color-amber-500)" : undefined }}>
                  ({attemptResult.ratingChange >= 0 ? "+" : ""}{attemptResult.ratingChange})
                </span>
              </span>
            )}
          </div>
          {isDone && (
            <button
              onClick={handleNext}
              style={{
                marginTop: "0.5rem",
                padding: "0.5rem 1.5rem",
                background: "var(--color-amber-500)",
                color: "var(--color-forest-950)",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: "0.9rem",
              }}
            >
              {t("nextPuzzle")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
