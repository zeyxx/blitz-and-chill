"use client";

import { useRef, useCallback } from "react";
import { useAnalysisStore } from "@/stores/analysis-store";
import { AnalysisManager } from "@/lib/chess/analysis-manager";
import { classifyAllMoves, computeAccuracy } from "@/lib/chess/move-classifier";
import type { MoveRecord, AnalysisPreset } from "@blitzchill/shared";

/**
 * Orchestrates analysis: initializes AnalysisManager, runs analysis,
 * updates the analysis store, and classifies moves on completion.
 */
export function useAnalysis(fens: string[], moves: MoveRecord[]) {
  const managerRef = useRef<AnalysisManager | null>(null);

  const config = useAnalysisStore((s) => s.config);
  const status = useAnalysisStore((s) => s.status);
  const progress = useAnalysisStore((s) => s.progress);
  const positionEvals = useAnalysisStore((s) => s.positionEvals);
  const moveAnalyses = useAnalysisStore((s) => s.moveAnalyses);
  const accuracy = useAnalysisStore((s) => s.accuracy);
  const preset = useAnalysisStore((s) => s.preset);

  const setPreset = useAnalysisStore((s) => s.setPreset);
  const setStatus = useAnalysisStore((s) => s.setStatus);
  const setProgress = useAnalysisStore((s) => s.setProgress);
  const addPositionEval = useAnalysisStore((s) => s.addPositionEval);
  const setPositionEvals = useAnalysisStore((s) => s.setPositionEvals);
  const setMoveAnalyses = useAnalysisStore((s) => s.setMoveAnalyses);
  const setAccuracy = useAnalysisStore((s) => s.setAccuracy);
  const reset = useAnalysisStore((s) => s.reset);

  const startAnalysis = useCallback(async () => {
    if (fens.length === 0) return;

    // Clean up any previous manager
    managerRef.current?.destroy();
    reset();

    const manager = new AnalysisManager();
    managerRef.current = manager;

    try {
      setStatus("initializing");
      await manager.init();
      setStatus("running");

      const evals = await manager.analyzeGame(
        fens,
        config,
        (p) => setProgress(p),
        (e) => addPositionEval(e)
      );

      // Check if cancelled during analysis
      if (useAnalysisStore.getState().status === "cancelled") return;

      setPositionEvals(evals);

      // Classify all moves and compute accuracy
      const analyses = classifyAllMoves(moves, evals);
      setMoveAnalyses(analyses);
      setAccuracy(computeAccuracy(analyses));

      setStatus("complete");
    } catch (err) {
      if (useAnalysisStore.getState().status !== "cancelled") {
        setStatus("error");
      }
    } finally {
      manager.destroy();
      managerRef.current = null;
    }
  }, [fens, moves, config, reset, setStatus, setProgress, addPositionEval, setPositionEvals, setMoveAnalyses, setAccuracy]);

  const cancelAnalysis = useCallback(() => {
    setStatus("cancelled");
    managerRef.current?.cancel();
    managerRef.current?.destroy();
    managerRef.current = null;
  }, [setStatus]);

  const changePreset = useCallback(
    (p: AnalysisPreset) => {
      setPreset(p);
    },
    [setPreset]
  );

  return {
    // State
    status,
    progress,
    positionEvals,
    moveAnalyses,
    accuracy,
    preset,
    config,

    // Actions
    startAnalysis,
    cancelAnalysis,
    changePreset,
    reset,
  };
}
