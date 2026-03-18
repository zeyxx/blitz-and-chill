"use client";

import { useTranslations } from "next-intl";
import type { MoveRecord, MoveAnalysis } from "@blitzchill/shared";
import { CLASSIFICATION_SYMBOLS, CLASSIFICATION_COLORS } from "@/lib/chess/classification-display";

interface AnnotatedMoveListProps {
  moves: MoveRecord[];
  moveAnalyses: MoveAnalysis[];
  currentMoveIndex: number;
  onClickMove: (moveIndex: number) => void;
  showAnnotations: boolean;
}

/**
 * Move list with classification icons and colored annotations.
 */
export default function AnnotatedMoveList({
  moves,
  moveAnalyses,
  currentMoveIndex,
  onClickMove,
  showAnnotations,
}: AnnotatedMoveListProps) {
  const t = useTranslations("review");

  // Build move pairs: { num, white, black, whiteIdx, blackIdx }
  const pairs: {
    num: number;
    white: { san: string; idx: number; analysis?: MoveAnalysis };
    black?: { san: string; idx: number; analysis?: MoveAnalysis };
  }[] = [];

  for (let i = 0; i < moves.length; i += 2) {
    const whiteAnalysis = moveAnalyses.find((a) => a.moveIndex === i);
    const blackAnalysis = moves[i + 1] ? moveAnalyses.find((a) => a.moveIndex === i + 1) : undefined;

    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: { san: moves[i]!.san, idx: i, analysis: whiteAnalysis },
      black: moves[i + 1]
        ? { san: moves[i + 1]!.san, idx: i + 1, analysis: blackAnalysis }
        : undefined,
    });
  }

  return (
    <div className="bg-card rounded-xl border border-card-border p-3">
      <h3 className="text-sm font-medium text-muted mb-2">{t("moves")}</h3>
      <div className="max-h-64 overflow-y-auto space-y-0.5 font-mono text-sm">
        {pairs.length === 0 && (
          <p className="text-muted text-xs text-center">{t("noMoves")}</p>
        )}
        {pairs.map((p) => (
          <div key={p.num} className="flex gap-1">
            <span className="text-muted w-6 text-right shrink-0">{p.num}.</span>
            <MoveButton
              san={p.white.san}
              analysis={p.white.analysis}
              isActive={currentMoveIndex === p.white.idx}
              showAnnotations={showAnnotations}
              onClick={() => onClickMove(p.white.idx)}
            />
            {p.black && (
              <MoveButton
                san={p.black.san}
                analysis={p.black.analysis}
                isActive={currentMoveIndex === p.black.idx}
                showAnnotations={showAnnotations}
                onClick={() => onClickMove(p.black!.idx)}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MoveButton({
  san,
  analysis,
  isActive,
  showAnnotations,
  onClick,
}: {
  san: string;
  analysis?: MoveAnalysis;
  isActive: boolean;
  showAnnotations: boolean;
  onClick: () => void;
}) {
  const symbol = analysis && showAnnotations
    ? CLASSIFICATION_SYMBOLS[analysis.classification]
    : "";
  const colorClass = analysis && showAnnotations
    ? CLASSIFICATION_COLORS[analysis.classification]
    : "";

  return (
    <button
      onClick={onClick}
      className={`flex-1 text-left px-1 rounded hover:bg-card-border/50 ${
        isActive ? "bg-accent/20 text-accent" : "text-foreground"
      }`}
    >
      {san}
      {symbol && (
        <span className={`ml-0.5 text-xs font-bold ${colorClass}`}>{symbol}</span>
      )}
    </button>
  );
}
