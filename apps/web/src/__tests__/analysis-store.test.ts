import { describe, it, expect, beforeEach } from "vitest";
import { useAnalysisStore } from "../stores/analysis-store";
import { ANALYSIS_PRESETS } from "@blitzchill/shared";
import type { PositionEval, MoveAnalysis } from "@blitzchill/shared";

describe("analysis-store", () => {
  beforeEach(() => {
    useAnalysisStore.getState().reset();
  });

  describe("initial state", () => {
    it("starts with idle status and quick preset", () => {
      const state = useAnalysisStore.getState();
      expect(state.status).toBe("idle");
      expect(state.preset).toBe("quick");
      expect(state.config).toEqual(ANALYSIS_PRESETS.quick);
      expect(state.positionEvals).toEqual([]);
      expect(state.moveAnalyses).toEqual([]);
    });

    it("has all UI toggles enabled by default", () => {
      const state = useAnalysisStore.getState();
      expect(state.showEvalBar).toBe(true);
      expect(state.showEvalGraph).toBe(true);
      expect(state.showEngineLines).toBe(true);
      expect(state.showAnnotations).toBe(true);
    });
  });

  describe("setPreset", () => {
    it("updates preset and config together", () => {
      useAnalysisStore.getState().setPreset("deep");
      const state = useAnalysisStore.getState();
      expect(state.preset).toBe("deep");
      expect(state.config).toEqual(ANALYSIS_PRESETS.deep);
    });
  });

  describe("setStatus", () => {
    it("updates status", () => {
      useAnalysisStore.getState().setStatus("running");
      expect(useAnalysisStore.getState().status).toBe("running");
    });
  });

  describe("setProgress", () => {
    it("updates progress", () => {
      useAnalysisStore.getState().setProgress({ total: 40, current: 10, currentDepth: 15 });
      const progress = useAnalysisStore.getState().progress;
      expect(progress.total).toBe(40);
      expect(progress.current).toBe(10);
    });
  });

  describe("addPositionEval", () => {
    it("appends to positionEvals", () => {
      const eval1: PositionEval = {
        fen: "fen1",
        moveIndex: -1,
        depth: 20,
        lines: [],
      };
      const eval2: PositionEval = {
        fen: "fen2",
        moveIndex: 0,
        depth: 20,
        lines: [],
      };

      useAnalysisStore.getState().addPositionEval(eval1);
      useAnalysisStore.getState().addPositionEval(eval2);

      expect(useAnalysisStore.getState().positionEvals).toHaveLength(2);
    });
  });

  describe("setMoveAnalyses", () => {
    it("sets the full array", () => {
      const analyses: MoveAnalysis[] = [
        {
          moveIndex: 0,
          san: "e4",
          evalBefore: { type: "cp", value: 20 },
          evalAfter: { type: "cp", value: 15 },
          cpLoss: 5,
          classification: "excellent",
          bestMove: "e2e4",
          isTopEngine: true,
        },
      ];

      useAnalysisStore.getState().setMoveAnalyses(analyses);
      expect(useAnalysisStore.getState().moveAnalyses).toHaveLength(1);
      expect(useAnalysisStore.getState().moveAnalyses[0]!.san).toBe("e4");
    });
  });

  describe("toggles", () => {
    it("toggles eval bar", () => {
      expect(useAnalysisStore.getState().showEvalBar).toBe(true);
      useAnalysisStore.getState().toggleEvalBar();
      expect(useAnalysisStore.getState().showEvalBar).toBe(false);
      useAnalysisStore.getState().toggleEvalBar();
      expect(useAnalysisStore.getState().showEvalBar).toBe(true);
    });

    it("toggles eval graph", () => {
      useAnalysisStore.getState().toggleEvalGraph();
      expect(useAnalysisStore.getState().showEvalGraph).toBe(false);
    });

    it("toggles engine lines", () => {
      useAnalysisStore.getState().toggleEngineLines();
      expect(useAnalysisStore.getState().showEngineLines).toBe(false);
    });

    it("toggles annotations", () => {
      useAnalysisStore.getState().toggleAnnotations();
      expect(useAnalysisStore.getState().showAnnotations).toBe(false);
    });
  });

  describe("reset", () => {
    it("clears results and resets status", () => {
      useAnalysisStore.getState().setStatus("complete");
      useAnalysisStore.getState().addPositionEval({
        fen: "f", moveIndex: 0, depth: 20, lines: [],
      });
      useAnalysisStore.getState().setMoveAnalyses([{
        moveIndex: 0, san: "e4", evalBefore: { type: "cp", value: 0 },
        evalAfter: { type: "cp", value: 0 }, cpLoss: 0,
        classification: "best", bestMove: "e2e4", isTopEngine: true,
      }]);

      useAnalysisStore.getState().reset();

      const state = useAnalysisStore.getState();
      expect(state.status).toBe("idle");
      expect(state.positionEvals).toEqual([]);
      expect(state.moveAnalyses).toEqual([]);
    });
  });
});
