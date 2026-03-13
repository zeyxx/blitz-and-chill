import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      "game.whiteToMove": "White to move",
      "game.blackToMove": "Black to move",
      "game.check": "Check!",
      "game.whiteWins": "White wins",
      "game.blackWins": "Black wins",
      "game.draw": "Draw",
      "game.capturedByWhite": "Captured by White",
      "game.capturedByBlack": "Captured by Black",
      "game.moveCounter": `Move ${params?.move} · ${params?.halfMoves} half-moves`,
      "game.reason.checkmate": "by checkmate",
      "solo.thinking": "AI is thinking...",
    };
    return map[key] ?? key;
  },
}));

let storeState: Record<string, unknown> = {};
vi.mock("@/stores/game-store", () => ({
  useGameStore: (selector: (s: any) => any) => selector(storeState),
}));

import GameInfo from "../components/chess/GameInfo";

describe("GameInfo", () => {
  it("shows white to move indicator", () => {
    storeState = {
      turn: "w", isCheck: false, isGameOver: false,
      result: null, endReason: null, isThinking: false,
      captured: { w: [], b: [] }, moves: [],
    };
    render(<GameInfo />);
    expect(screen.getByText("White to move")).toBeDefined();
  });

  it("shows black to move indicator", () => {
    storeState = {
      turn: "b", isCheck: false, isGameOver: false,
      result: null, endReason: null, isThinking: false,
      captured: { w: [], b: [] }, moves: [],
    };
    render(<GameInfo />);
    expect(screen.getByText("Black to move")).toBeDefined();
  });

  it("shows check indicator", () => {
    storeState = {
      turn: "w", isCheck: true, isGameOver: false,
      result: null, endReason: null, isThinking: false,
      captured: { w: [], b: [] }, moves: [],
    };
    const { container } = render(<GameInfo />);
    expect(container.textContent).toContain("Check!");
  });

  it("shows AI thinking indicator", () => {
    storeState = {
      turn: "b", isCheck: false, isGameOver: false,
      result: null, endReason: null, isThinking: true,
      captured: { w: [], b: [] }, moves: [],
    };
    render(<GameInfo />);
    expect(screen.getByText("AI is thinking...")).toBeDefined();
  });

  it("shows game over result — White wins", () => {
    storeState = {
      turn: "w", isCheck: false, isGameOver: true,
      result: "white_win", endReason: "checkmate", isThinking: false,
      captured: { w: [], b: [] }, moves: [],
    };
    render(<GameInfo />);
    expect(screen.getByText("White wins")).toBeDefined();
    expect(screen.getByText("by checkmate")).toBeDefined();
  });

  it("shows move counter", () => {
    storeState = {
      turn: "w", isCheck: false, isGameOver: false,
      result: null, endReason: null, isThinking: false,
      captured: { w: [], b: [] },
      moves: [{ san: "e4" }, { san: "e5" }, { san: "Nf3" }],
    };
    render(<GameInfo />);
    expect(screen.getByText("Move 2 · 3 half-moves")).toBeDefined();
  });

  it("renders captured pieces", () => {
    storeState = {
      turn: "w", isCheck: false, isGameOver: false,
      result: null, endReason: null, isThinking: false,
      captured: { w: ["p", "n"], b: ["q"] },
      moves: [],
    };
    const { container } = render(<GameInfo />);
    // Black pawn ♟ captured by white, white queen ♛ captured by black
    expect(container.textContent).toContain("\u265F"); // pawn symbol
    expect(container.textContent).toContain("\u265B"); // queen symbol
  });
});
