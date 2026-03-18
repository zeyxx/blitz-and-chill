"use client";

import type { EngineScore } from "@blitzchill/shared";
import { scoreToCP } from "@/lib/chess/move-classifier";

interface EvalBarProps {
  score: EngineScore | null;
  orientation?: "white" | "black";
}

/**
 * Vertical evaluation bar showing the engine assessment.
 * White portion grows from the bottom; black portion from the top.
 * Uses a sigmoid function for smooth scaling.
 */
export default function EvalBar({ score, orientation = "white" }: EvalBarProps) {
  const cp = score ? scoreToCP(score) : 0;

  // Sigmoid scaling: maps (-inf, +inf) centipawns to (0%, 100%) white share
  // At 0cp → 50%, at ±400cp → ~88%/12%, mate → ~100%/0%
  const whitePercent = 100 / (1 + Math.exp(-cp / 200));

  // Flip if board is oriented for black
  const displayPercent = orientation === "white" ? whitePercent : 100 - whitePercent;

  // Format score for display
  const displayScore = formatScore(score);

  return (
    <div className="relative w-6 h-full min-h-[200px] rounded overflow-hidden border border-card-border flex-shrink-0">
      {/* Black portion (top) */}
      <div
        className="absolute top-0 left-0 right-0 bg-neutral-800 transition-all duration-300 ease-out"
        style={{ height: `${100 - displayPercent}%` }}
      />
      {/* White portion (bottom) */}
      <div
        className="absolute bottom-0 left-0 right-0 bg-neutral-100 transition-all duration-300 ease-out"
        style={{ height: `${displayPercent}%` }}
      />
      {/* Score label */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className={`text-[9px] font-bold rotate-[-90deg] whitespace-nowrap select-none ${
            displayPercent > 50 ? "text-neutral-800" : "text-neutral-100"
          }`}
        >
          {displayScore}
        </span>
      </div>
    </div>
  );
}

function formatScore(score: EngineScore | null): string {
  if (!score) return "0.0";
  if (score.type === "mate") {
    return `M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  const sign = pawns > 0 ? "+" : "";
  return `${sign}${pawns.toFixed(1)}`;
}
