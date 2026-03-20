import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      title: "New Game",
      timeControl: "Time Control",
      aiDifficulty: "AI Difficulty",
      level: `Level ${params?.level}`,
      playAs: "Play as",
      white: "White",
      black: "Black",
      random: "Random",
      startGame: "Start Game",
      beginner: "Beginner",
      maximum: "Maximum",
      or: "or",
      "difficulty.3": "Easy",
    };
    return map[key] ?? key;
  },
}));

import GameSetup from "../components/chess/GameSetup";

describe("GameSetup", () => {
  it("renders title and time control buttons", () => {
    render(<GameSetup onStart={vi.fn()} />);
    expect(screen.getByText("New Game")).toBeDefined();
    expect(screen.getByText("Time Control")).toBeDefined();
  });

  it("renders difficulty slider in solo mode", () => {
    const { container } = render(<GameSetup onStart={vi.fn()} mode="solo" />);
    expect(screen.getByText("AI Difficulty")).toBeDefined();
    const slider = container.querySelector("input[type='range']");
    expect(slider).not.toBeNull();
  });

  it("hides difficulty slider in online mode", () => {
    const { container } = render(<GameSetup onStart={vi.fn()} mode="online" />);
    const slider = container.querySelector("input[type='range']");
    expect(slider).toBeNull();
  });

  it("renders color selection in solo mode", () => {
    render(<GameSetup onStart={vi.fn()} mode="solo" />);
    expect(screen.getByText("White")).toBeDefined();
    expect(screen.getByText("Black")).toBeDefined();
    expect(screen.getByText("Random")).toBeDefined();
  });

  it("hides color selection in online mode", () => {
    render(<GameSetup onStart={vi.fn()} mode="online" />);
    // Only the primary button and time control should be visible
    const buttons = screen.getAllByRole("button");
    const colorButtons = buttons.filter(
      (b) => b.textContent?.includes("White") || b.textContent?.includes("Black") || b.textContent?.includes("Random")
    );
    expect(colorButtons.length).toBe(0);
  });

  it("calls onStart with config when primary button clicked", () => {
    const onStart = vi.fn();
    render(<GameSetup onStart={onStart} />);
    fireEvent.click(screen.getByText("Start Game"));
    expect(onStart).toHaveBeenCalledTimes(1);
    const config = onStart.mock.calls[0]![0];
    expect(config.timeControl).toBeDefined();
    expect(config.difficulty).toBeDefined();
    expect(config.playerColor).toBeDefined();
  });

  it("uses custom submit label", () => {
    render(<GameSetup onStart={vi.fn()} submitLabel="Find Match" />);
    expect(screen.getByText("Find Match")).toBeDefined();
  });

  it("renders secondary action when provided", () => {
    render(
      <GameSetup
        onStart={vi.fn()}
        onSecondaryAction={vi.fn()}
        secondaryLabel="Create Challenge"
      />
    );
    expect(screen.getByText("Create Challenge")).toBeDefined();
    expect(screen.getByText("or")).toBeDefined();
  });

  it("calls onSecondaryAction when secondary button clicked", () => {
    const onSecondary = vi.fn();
    render(
      <GameSetup
        onStart={vi.fn()}
        onSecondaryAction={onSecondary}
        secondaryLabel="Create Challenge"
      />
    );
    fireEvent.click(screen.getByText("Create Challenge"));
    expect(onSecondary).toHaveBeenCalledTimes(1);
  });

  it("does not render secondary button without secondaryLabel", () => {
    render(<GameSetup onStart={vi.fn()} onSecondaryAction={vi.fn()} />);
    // Only time control buttons + primary button, no secondary
    expect(screen.queryByText("or")).toBeNull();
  });
});
