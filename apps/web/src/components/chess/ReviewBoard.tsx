"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Chessboard } from "react-chessboard";
import { createChessInstance } from "@blitzchill/shared";
import type { MoveRecord } from "@blitzchill/shared";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useAnalysisStore } from "@/stores/analysis-store";
import AnalysisBoard from "./AnalysisBoard";
import AnnotatedMoveList from "./AnnotatedMoveList";
import EngineLines from "./EngineLines";
import AnalysisControls from "./AnalysisControls";
import EvalGraph from "./EvalGraph";

interface ReviewBoardProps {
  moves: MoveRecord[];
  orientation?: "white" | "black";
  analysisEnabled?: boolean;
}

export default function ReviewBoard({ moves, orientation = "white", analysisEnabled = false }: ReviewBoardProps) {
  const t = useTranslations("review");
  const [moveIndex, setMoveIndex] = useState(-1);

  // Precompute all FENs
  const fens = useMemo(() => {
    const startFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const positions = [startFen];
    const chess = createChessInstance();
    for (const m of moves) {
      try {
        chess.move({ from: m.from, to: m.to, promotion: m.san.includes("=") ? (m.san.slice(-1).toLowerCase() as "q" | "r" | "b" | "n") : undefined });
        positions.push(chess.fen());
      } catch {
        // If from/to are empty (replay from DB), use SAN
        try {
          chess.move(m.san);
          positions.push(chess.fen());
        } catch {
          break;
        }
      }
    }
    return positions;
  }, [moves]);

  // Analysis hook (only active when analysisEnabled)
  const analysis = useAnalysis(fens, moves);
  const {
    showEvalBar,
    showEvalGraph,
    showEngineLines,
    showAnnotations,
    toggleEvalBar,
    toggleEvalGraph,
    toggleEngineLines,
    toggleAnnotations,
  } = useAnalysisStore();

  const fen = fens[moveIndex + 1] ?? fens[0]!;
  const lastMove = moveIndex >= 0 && moves[moveIndex]
    ? { from: moves[moveIndex]!.from, to: moves[moveIndex]!.to }
    : null;

  // Current position eval for engine lines and eval bar
  const currentEval = analysis.positionEvals.find((e) => e.moveIndex === moveIndex) ?? null;
  const currentMoveAnalysis = analysis.moveAnalyses.find((a) => a.moveIndex === moveIndex);

  const goFirst = useCallback(() => setMoveIndex(-1), []);
  const goPrev = useCallback(() => setMoveIndex((i) => Math.max(-1, i - 1)), []);
  const goNext = useCallback(() => setMoveIndex((i) => Math.min(moves.length - 1, i + 1)), [moves.length]);
  const goLast = useCallback(() => setMoveIndex(moves.length - 1), [moves.length]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "Home") goFirst();
      else if (e.key === "End") goLast();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goFirst, goPrev, goNext, goLast]);

  // Cleanup analysis on unmount
  useEffect(() => {
    return () => {
      analysis.cancelAnalysis();
      analysis.reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isAnalysisActive = analysisEnabled && analysis.status !== "idle";
  const isAnalysisComplete = analysis.status === "complete";

  // Highlight squares for last move (non-analysis mode)
  const customSquareStyles: Record<string, React.CSSProperties> = {};
  if (lastMove?.from && lastMove?.to) {
    customSquareStyles[lastMove.from] = { backgroundColor: "rgba(255,255,0,0.3)" };
    customSquareStyles[lastMove.to] = { backgroundColor: "rgba(255,255,0,0.4)" };
  }

  // Move pairs for basic notation (non-analysis mode)
  const pairs: { num: number; white: string; black?: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      num: Math.floor(i / 2) + 1,
      white: moves[i]!.san,
      black: moves[i + 1]?.san,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Analysis controls */}
      {analysisEnabled && (
        <AnalysisControls
          preset={analysis.preset}
          status={analysis.status}
          progress={analysis.progress}
          showEvalBar={showEvalBar}
          showEvalGraph={showEvalGraph}
          showEngineLines={showEngineLines}
          showAnnotations={showAnnotations}
          onChangePreset={analysis.changePreset}
          onStart={analysis.startAnalysis}
          onCancel={analysis.cancelAnalysis}
          onToggleEvalBar={toggleEvalBar}
          onToggleEvalGraph={toggleEvalGraph}
          onToggleEngineLines={toggleEngineLines}
          onToggleAnnotations={toggleAnnotations}
        />
      )}

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Board */}
        <div className="flex-1 flex flex-col items-center gap-2">
          {isAnalysisActive ? (
            <AnalysisBoard
              fen={fen}
              orientation={orientation}
              lastMove={lastMove}
              bestMove={currentMoveAnalysis?.bestMove ?? null}
              currentEval={currentEval}
              showEvalBar={showEvalBar && isAnalysisComplete}
            />
          ) : (
            <div className="w-full max-w-[min(100vw-2rem,80vh)]">
              <Chessboard
                options={{
                  position: fen,
                  boardOrientation: orientation,
                  allowDragging: false,
                  squareStyles: customSquareStyles,
                  boardStyle: {
                    borderRadius: "4px",
                    boxShadow: "0 4px 24px rgba(0, 0, 0, 0.3)",
                  },
                  darkSquareStyle: { backgroundColor: "var(--chess-dark, #779952)" },
                  lightSquareStyle: { backgroundColor: "var(--chess-light, #edeed1)" },
                }}
              />
            </div>
          )}

          {/* Navigation controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={goFirst}
              disabled={moveIndex === -1}
              className="px-3 py-1.5 bg-card border border-card-border rounded text-foreground disabled:opacity-30 text-sm"
              aria-label={t("first")}
            >
              {"⟨⟨"}
            </button>
            <button
              onClick={goPrev}
              disabled={moveIndex === -1}
              className="px-3 py-1.5 bg-card border border-card-border rounded text-foreground disabled:opacity-30 text-sm"
              aria-label={t("previous")}
            >
              {"⟨"}
            </button>
            <span className="text-xs text-muted px-2 min-w-[4rem] text-center">
              {moveIndex + 1} / {moves.length}
            </span>
            <button
              onClick={goNext}
              disabled={moveIndex === moves.length - 1}
              className="px-3 py-1.5 bg-card border border-card-border rounded text-foreground disabled:opacity-30 text-sm"
              aria-label={t("next")}
            >
              {"⟩"}
            </button>
            <button
              onClick={goLast}
              disabled={moveIndex === moves.length - 1}
              className="px-3 py-1.5 bg-card border border-card-border rounded text-foreground disabled:opacity-30 text-sm"
              aria-label={t("last")}
            >
              {"⟩⟩"}
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-64 flex flex-col gap-3">
          {/* Engine lines */}
          {isAnalysisComplete && showEngineLines && currentEval && (
            <div className="bg-card rounded-xl border border-card-border p-3">
              <EngineLines lines={currentEval.lines} />
            </div>
          )}

          {/* Move list */}
          {isAnalysisComplete ? (
            <AnnotatedMoveList
              moves={moves}
              moveAnalyses={analysis.moveAnalyses}
              currentMoveIndex={moveIndex}
              onClickMove={setMoveIndex}
              showAnnotations={showAnnotations}
            />
          ) : (
            <div className="w-full bg-card rounded-xl border border-card-border p-3">
              <h3 className="text-sm font-medium text-muted mb-2">{t("moves")}</h3>
              <div className="max-h-64 overflow-y-auto space-y-0.5 font-mono text-sm">
                {pairs.length === 0 && (
                  <p className="text-muted text-xs text-center">{t("noMoves")}</p>
                )}
                {pairs.map((p) => (
                  <div key={p.num} className="flex gap-1">
                    <span className="text-muted w-6 text-right">{p.num}.</span>
                    <button
                      onClick={() => setMoveIndex((p.num - 1) * 2)}
                      className={`flex-1 text-left px-1 rounded hover:bg-card-border/50 ${
                        moveIndex === (p.num - 1) * 2 ? "bg-accent/20 text-accent" : "text-foreground"
                      }`}
                    >
                      {p.white}
                    </button>
                    {p.black && (
                      <button
                        onClick={() => setMoveIndex((p.num - 1) * 2 + 1)}
                        className={`flex-1 text-left px-1 rounded hover:bg-card-border/50 ${
                          moveIndex === (p.num - 1) * 2 + 1 ? "bg-accent/20 text-accent" : "text-foreground"
                        }`}
                      >
                        {p.black}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Accuracy badges */}
      {isAnalysisComplete && analysis.accuracy && (
        <div className="flex justify-center gap-6">
          <div className="flex items-center gap-2 bg-card rounded-lg border border-card-border px-4 py-2">
            <div className="w-3 h-3 rounded-full bg-white border border-card-border" />
            <span className="text-sm text-muted">{t("accuracy")}</span>
            <span className="text-lg font-bold text-foreground">{analysis.accuracy.white}%</span>
          </div>
          <div className="flex items-center gap-2 bg-card rounded-lg border border-card-border px-4 py-2">
            <div className="w-3 h-3 rounded-full bg-zinc-800 border border-card-border" />
            <span className="text-sm text-muted">{t("accuracy")}</span>
            <span className="text-lg font-bold text-foreground">{analysis.accuracy.black}%</span>
          </div>
        </div>
      )}

      {/* Eval graph (below board) */}
      {isAnalysisComplete && showEvalGraph && analysis.positionEvals.length > 0 && (
        <EvalGraph
          positionEvals={analysis.positionEvals}
          currentMoveIndex={moveIndex}
          onClickMove={setMoveIndex}
        />
      )}
    </div>
  );
}
