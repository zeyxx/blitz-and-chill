"use client";

import { create } from "zustand";
import type {
  AnalysisConfig,
  AnalysisStatus,
  AnalysisProgress,
  PositionEval,
  MoveAnalysis,
  AnalysisPreset,
  GameAccuracy,
} from "@blitzchill/shared";
import { ANALYSIS_PRESETS } from "@blitzchill/shared";

interface AnalysisSlice {
  // Config
  config: AnalysisConfig;
  preset: AnalysisPreset;

  // Status
  status: AnalysisStatus;
  progress: AnalysisProgress;

  // Results
  positionEvals: PositionEval[];
  moveAnalyses: MoveAnalysis[];
  accuracy: GameAccuracy | null;

  // UI toggles
  showEvalBar: boolean;
  showEvalGraph: boolean;
  showEngineLines: boolean;
  showAnnotations: boolean;

  // Actions
  setPreset: (preset: AnalysisPreset) => void;
  setStatus: (status: AnalysisStatus) => void;
  setProgress: (progress: AnalysisProgress) => void;
  addPositionEval: (eval_: PositionEval) => void;
  setPositionEvals: (evals: PositionEval[]) => void;
  setMoveAnalyses: (analyses: MoveAnalysis[]) => void;
  setAccuracy: (accuracy: GameAccuracy) => void;
  toggleEvalBar: () => void;
  toggleEvalGraph: () => void;
  toggleEngineLines: () => void;
  toggleAnnotations: () => void;
  reset: () => void;
}

const INITIAL_PROGRESS: AnalysisProgress = { total: 0, current: 0, currentDepth: 0 };

export const useAnalysisStore = create<AnalysisSlice>((set) => ({
  // Config
  config: ANALYSIS_PRESETS.quick,
  preset: "quick",

  // Status
  status: "idle",
  progress: INITIAL_PROGRESS,

  // Results
  positionEvals: [],
  moveAnalyses: [],
  accuracy: null,

  // UI toggles
  showEvalBar: true,
  showEvalGraph: true,
  showEngineLines: true,
  showAnnotations: true,

  // Actions
  setPreset: (preset) =>
    set({ preset, config: ANALYSIS_PRESETS[preset] }),
  setStatus: (status) => set({ status }),
  setProgress: (progress) => set({ progress }),
  addPositionEval: (eval_) =>
    set((state) => ({ positionEvals: [...state.positionEvals, eval_] })),
  setPositionEvals: (evals) => set({ positionEvals: evals }),
  setMoveAnalyses: (analyses) => set({ moveAnalyses: analyses }),
  setAccuracy: (accuracy) => set({ accuracy }),
  toggleEvalBar: () => set((s) => ({ showEvalBar: !s.showEvalBar })),
  toggleEvalGraph: () => set((s) => ({ showEvalGraph: !s.showEvalGraph })),
  toggleEngineLines: () => set((s) => ({ showEngineLines: !s.showEngineLines })),
  toggleAnnotations: () => set((s) => ({ showAnnotations: !s.showAnnotations })),
  reset: () =>
    set({
      status: "idle",
      progress: INITIAL_PROGRESS,
      positionEvals: [],
      moveAnalyses: [],
      accuracy: null,
    }),
}));
