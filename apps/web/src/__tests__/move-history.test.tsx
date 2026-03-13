import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen } from "@testing-library/react";

// jsdom doesn't implement scrollTo
beforeAll(() => {
  Element.prototype.scrollTo = vi.fn();
});

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    if (key === "noMovesYet") return "No moves yet";
    return key;
  },
}));

// Mock the store — MoveHistory reads from useGameStore
const mockMoves: { san: string }[] = [];
vi.mock("@/stores/game-store", () => ({
  useGameStore: (selector: (s: any) => any) =>
    selector({ moves: mockMoves }),
}));

import MoveHistory from "../components/chess/MoveHistory";

describe("MoveHistory", () => {
  it("shows 'No moves yet' when empty", () => {
    mockMoves.length = 0;
    render(<MoveHistory />);
    expect(screen.getByText("No moves yet")).toBeDefined();
  });

  it("renders a single white move", () => {
    mockMoves.length = 0;
    mockMoves.push({ san: "e4" });
    render(<MoveHistory />);
    expect(screen.getByText("1.")).toBeDefined();
    expect(screen.getByText("e4")).toBeDefined();
  });

  it("renders a pair of moves", () => {
    mockMoves.length = 0;
    mockMoves.push({ san: "e4" }, { san: "e5" });
    render(<MoveHistory />);
    expect(screen.getByText("1.")).toBeDefined();
    expect(screen.getByText("e4")).toBeDefined();
    expect(screen.getByText("e5")).toBeDefined();
  });

  it("renders multiple pairs with correct numbering", () => {
    mockMoves.length = 0;
    mockMoves.push(
      { san: "e4" }, { san: "e5" },
      { san: "Nf3" }, { san: "Nc6" },
      { san: "Bb5" }
    );
    render(<MoveHistory />);
    expect(screen.getByText("1.")).toBeDefined();
    expect(screen.getByText("2.")).toBeDefined();
    expect(screen.getByText("3.")).toBeDefined();
    expect(screen.getByText("Bb5")).toBeDefined();
  });

  it("uses monospace font for move display", () => {
    mockMoves.length = 0;
    mockMoves.push({ san: "e4" });
    const { container } = render(<MoveHistory />);
    expect(container.innerHTML).toContain("font-mono");
  });
});
