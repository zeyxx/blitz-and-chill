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

export default function PuzzlesPage() {
  const t = useTranslations("puzzles");
  const [puzzleData, setPuzzleData] = useState<PuzzleData | null>(null);
  const [fetchError, setFetchError] = useState(false);

  const { fen, status, boardOrientation, handleMove, getLegalMoves, attemptResult, moveIndex, solutionMoves } =
    usePuzzle(puzzleData);

  useEffect(() => {
    fetch("/api/puzzles/daily")
      .then((r) => r.json())
      .then((data: { puzzle?: PuzzleData }) => {
        if (data.puzzle) setPuzzleData(data.puzzle);
        else setFetchError(true);
      })
      .catch(() => setFetchError(true));
  }, []);

  const onDrop = useCallback(
    ({ sourceSquare, targetSquare, piece }: { piece: { pieceType: string }; sourceSquare: string; targetSquare: string | null }): boolean => {
      if (!targetSquare) return false;
      const pt = piece.pieceType;
      const promotion = pt.length > 1 ? pt[1]?.toLowerCase() : undefined;
      return handleMove(sourceSquare, targetSquare, promotion);
    },
    [handleMove],
  );

  const statusColor =
    status === "solved" ? "var(--color-amber-500)" :
    status === "failed" ? "color-mix(in srgb, var(--color-cream-50) 60%, transparent)" :
    status === "correct" ? "var(--color-amber-500)" :
    "var(--color-cream-50)";

  const statusLabel =
    status === "loading" ? t("loading") :
    status === "solved" ? t("solved") :
    status === "failed" ? t("failed") :
    status === "correct" ? t("correct") :
    status === "error" || fetchError ? t("noData") :
    t("findBestMove");

  const getHintText = () => {
    if (moveIndex >= solutionMoves.length) return null;
    const hint = solutionMoves[moveIndex];
    if (!hint) return null;
    const from = hint.slice(0, 2);
    const to = hint.slice(2, 4);
    return `Hint: ${from}${to}`;
  };

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center p-4 gap-6"
      style={{ background: "var(--color-forest-950)" }}
    >
      <h1
        className="t-heading"
        style={{ color: "var(--color-cream-50)", fontSize: "clamp(1.25rem, 3vw, 1.75rem)" }}
      >
        {t("daily")}
      </h1>

      {/* Board perspective indicator */}
      {fen && (
        <p style={{ margin: 0, fontSize: "14px", color: "var(--color-cream-50)", opacity: 0.6 }}>
          {boardOrientation === "white" ? "♙ Playing White" : "♟ Playing Black"}
        </p>
      )}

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
            <p style={{ color: "var(--color-cream-50)", opacity: 0.6 }}>{t("loading")}</p>
          </div>
        )}
      </div>

      {/* Status */}
      <p
        className="t-tagline"
        style={{ color: statusColor, minHeight: "1.5rem", textAlign: "center" }}
      >
        {statusLabel}
      </p>

      {/* Hint button */}
      {status === "playing" && (
        <button
          onClick={() => alert(getHintText())}
          className="bc-btn-ghost"
          style={{ fontSize: "14px", padding: "8px 16px" }}
        >
          💡 {t("hint")}
        </button>
      )}

      {/* Puzzle info */}
      {puzzleData && (
        <div
          style={{
            display: "flex",
            gap: "1.5rem",
            color: "var(--color-cream-50)",
            opacity: 0.6,
            fontSize: "0.875rem",
          }}
        >
          <span>{t("rating")}: {puzzleData.rating}</span>
          {attemptResult && (
            <span>
              {t("yourRating")}: {attemptResult.newRating}{" "}
              <span style={{ color: attemptResult.ratingChange >= 0 ? "var(--color-amber-500)" : undefined }}>
                ({attemptResult.ratingChange >= 0 ? "+" : ""}{attemptResult.ratingChange})
              </span>
            </span>
          )}
          {attemptResult?.currentStreak && attemptResult.currentStreak > 1 && (
            <span>{t("streak", { n: attemptResult.currentStreak })}</span>
          )}
        </div>
      )}
    </div>
  );
}
