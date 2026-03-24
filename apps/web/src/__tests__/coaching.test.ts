import { describe, it, expect, beforeEach } from "vitest";
import { usePreferencesStore } from "../stores/preferences-store";
import {
  classifyMove,
  computeCPLoss,
  normalizeToWhite,
} from "../lib/chess/move-classifier";

describe("coaching preferences", () => {
  beforeEach(() => {
    usePreferencesStore.getState().reset();
  });

  it("defaults to 'silent' coaching mode", () => {
    expect(usePreferencesStore.getState().coachingMode).toBe("silent");
  });

  it("can set coaching mode to 'off'", () => {
    usePreferencesStore.getState().setCoachingMode("off");
    expect(usePreferencesStore.getState().coachingMode).toBe("off");
  });

  it("can set coaching mode to 'hints'", () => {
    usePreferencesStore.getState().setCoachingMode("hints");
    expect(usePreferencesStore.getState().coachingMode).toBe("hints");
  });

  it("reset restores 'silent' as default", () => {
    usePreferencesStore.getState().setCoachingMode("off");
    usePreferencesStore.getState().reset();
    expect(usePreferencesStore.getState().coachingMode).toBe("silent");
  });
});

describe("coaching classification logic", () => {
  describe("classifyMove thresholds", () => {
    it("classifies 0 cpLoss + top engine as best", () => {
      expect(classifyMove(0, true)).toBe("best");
    });

    it("classifies 0 cpLoss + NOT top engine as brilliant", () => {
      expect(classifyMove(0, false)).toBe("brilliant");
    });

    it("classifies 5 cpLoss as excellent", () => {
      expect(classifyMove(5, false)).toBe("excellent");
    });

    it("classifies 20 cpLoss as good", () => {
      expect(classifyMove(20, false)).toBe("good");
    });

    it("classifies 50 cpLoss as inaccuracy", () => {
      expect(classifyMove(50, false)).toBe("inaccuracy");
    });

    it("classifies 150 cpLoss as mistake", () => {
      expect(classifyMove(150, false)).toBe("mistake");
    });

    it("classifies 300 cpLoss as blunder", () => {
      expect(classifyMove(300, false)).toBe("blunder");
    });
  });

  describe("computeCPLoss", () => {
    it("computes loss for white move (eval drops)", () => {
      const loss = computeCPLoss(
        { type: "cp", value: 100 },
        { type: "cp", value: 50 },
        true,
      );
      expect(loss).toBe(50);
    });

    it("computes loss for black move (eval rises = bad for black)", () => {
      const loss = computeCPLoss(
        { type: "cp", value: -100 },
        { type: "cp", value: -50 },
        false,
      );
      expect(loss).toBe(50);
    });

    it("returns 0 when move improves position", () => {
      const loss = computeCPLoss(
        { type: "cp", value: 50 },
        { type: "cp", value: 100 },
        true,
      );
      expect(loss).toBe(0);
    });

    it("handles mate scores", () => {
      const loss = computeCPLoss(
        { type: "cp", value: 200 },
        { type: "mate", value: -3 },
        true,
      );
      // White had +200, now getting mated → huge loss
      expect(loss).toBeGreaterThan(90000);
    });
  });

  describe("normalizeToWhite", () => {
    it("keeps score as-is when white to move", () => {
      const score = normalizeToWhite({ type: "cp", value: 50 }, true);
      expect(score.value).toBe(50);
    });

    it("flips sign when black to move", () => {
      const score = normalizeToWhite({ type: "cp", value: 50 }, false);
      expect(score.value).toBe(-50);
    });

    it("flips mate score for black", () => {
      const score = normalizeToWhite({ type: "mate", value: 3 }, false);
      expect(score.value).toBe(-3);
    });
  });
});
