"use client";

import { useMemo } from "react";
import type { PositionEval } from "@blitzchill/shared";
import { scoreToCP } from "@/lib/chess/move-classifier";

interface EvalGraphProps {
  positionEvals: PositionEval[];
  currentMoveIndex: number;
  onClickMove?: (moveIndex: number) => void;
}

const WIDTH = 600;
const HEIGHT = 100;
const CLAMP = 500; // Max centipawns for display

/**
 * SVG evaluation graph showing advantage over time.
 * Y-axis: white advantage (positive up). Clickable to navigate.
 */
export default function EvalGraph({ positionEvals, currentMoveIndex, onClickMove }: EvalGraphProps) {
  const points = useMemo(() => {
    if (positionEvals.length === 0) return [];

    return positionEvals.map((pe) => {
      const bestLine = pe.lines[0];
      if (!bestLine) return 0;

      // Normalize to white's perspective
      const isWhiteToMove = pe.fen.split(" ")[1] === "w";
      const rawCP = scoreToCP(bestLine.score);
      const whiteCP = isWhiteToMove ? rawCP : -rawCP;

      return Math.max(-CLAMP, Math.min(CLAMP, whiteCP));
    });
  }, [positionEvals]);

  if (points.length === 0) return null;

  const midY = HEIGHT / 2;
  const stepX = points.length > 1 ? WIDTH / (points.length - 1) : WIDTH;

  // Build SVG path
  const pathData = points
    .map((cp, i) => {
      const x = i * stepX;
      const y = midY - (cp / CLAMP) * midY;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  // Fill area: path down to baseline, across, back up
  const fillData = `${pathData} L ${((points.length - 1) * stepX).toFixed(1)} ${midY} L 0 ${midY} Z`;

  // Current position indicator
  const currentIdx = currentMoveIndex + 1; // positionEvals[0] = start (-1)
  const cursorX = currentIdx >= 0 && currentIdx < points.length
    ? currentIdx * stepX
    : null;

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onClickMove) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = clickX / rect.width;
    const idx = Math.round(ratio * (points.length - 1));
    const moveIndex = idx - 1; // Convert back to moveIndex (-1 = start)
    onClickMove(Math.max(-1, Math.min(moveIndex, points.length - 2)));
  };

  return (
    <div className="w-full bg-card rounded-lg border border-card-border p-2">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-16 cursor-pointer"
        preserveAspectRatio="none"
        onClick={handleClick}
      >
        {/* Background halves */}
        <rect x="0" y="0" width={WIDTH} height={midY} fill="rgba(0,0,0,0.05)" />
        <rect x="0" y={midY} width={WIDTH} height={midY} fill="rgba(255,255,255,0.05)" />

        {/* Center line */}
        <line x1="0" y1={midY} x2={WIDTH} y2={midY} stroke="var(--color-card-border)" strokeWidth="0.5" />

        {/* Advantage fill */}
        <path d={fillData} fill="rgba(255,255,255,0.15)" />

        {/* Eval curve */}
        <path d={pathData} fill="none" stroke="var(--color-accent)" strokeWidth="1.5" />

        {/* Current position cursor */}
        {cursorX !== null && (
          <line
            x1={cursorX}
            y1={0}
            x2={cursorX}
            y2={HEIGHT}
            stroke="var(--color-foreground)"
            strokeWidth="1"
            opacity="0.6"
          />
        )}
      </svg>
    </div>
  );
}
