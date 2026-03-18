"use client";

import { Chessboard } from "react-chessboard";
import EvalBar from "./EvalBar";
import type { PositionEval } from "@blitzchill/shared";

interface AnalysisBoardProps {
  fen: string;
  orientation: "white" | "black";
  lastMove: { from: string; to: string } | null;
  bestMove: string | null;
  currentEval: PositionEval | null;
  showEvalBar: boolean;
}

/**
 * Chessboard + eval bar + best move arrow composite.
 */
export default function AnalysisBoard({
  fen,
  orientation,
  lastMove,
  bestMove,
  currentEval,
  showEvalBar,
}: AnalysisBoardProps) {
  // Highlight last move squares
  const customSquareStyles: Record<string, React.CSSProperties> = {};
  if (lastMove?.from && lastMove?.to) {
    customSquareStyles[lastMove.from] = { backgroundColor: "rgba(255,255,0,0.3)" };
    customSquareStyles[lastMove.to] = { backgroundColor: "rgba(255,255,0,0.4)" };
  }

  // Best move arrow
  const arrows: { startSquare: string; endSquare: string; color: string }[] = [];
  if (bestMove && bestMove.length >= 4) {
    const from = bestMove.slice(0, 2);
    const to = bestMove.slice(2, 4);
    arrows.push({ startSquare: from, endSquare: to, color: "rgb(0,180,80)" });
  }

  const score = currentEval?.lines[0]?.score ?? null;

  return (
    <div className="flex gap-1">
      {showEvalBar && (
        <div className="hidden sm:block">
          <EvalBar score={score} orientation={orientation} />
        </div>
      )}
      <div className="flex-1 w-full max-w-[min(100vw-2rem,80vh)]">
        <Chessboard
          options={{
            position: fen,
            boardOrientation: orientation,
            allowDragging: false,
            squareStyles: customSquareStyles,
            arrows,
            boardStyle: {
              borderRadius: "4px",
              boxShadow: "0 4px 24px rgba(0, 0, 0, 0.3)",
            },
            darkSquareStyle: { backgroundColor: "var(--chess-dark, #779952)" },
            lightSquareStyle: { backgroundColor: "var(--chess-light, #edeed1)" },
          }}
        />
      </div>
    </div>
  );
}
