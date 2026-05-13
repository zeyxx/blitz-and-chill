import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      title: "New Game",
      timeControl: "Time Control",
      aiDifficulty: "Difficulty",
      playAs: "Play as",
      white: "White",
      black: "Black",
      random: "Random",
      startGame: "Start Game",
      tcQuick: "Quick",
      tcStandard: "Standard",
      tcChill: "Chill",
      tcLong: "Long",
      difficultyCalm: "Calm",
      difficultyCalmDesc: "Forgiving bot",
      difficultyStandard: "Standard",
      difficultyStandardDesc: "Club level",
      difficultyIntense: "Intense",
      difficultyIntenseDesc: "Sharp bot",
    };
    return map[key] ?? key;
  },
}));

import GameSetup from "../components/chess/GameSetup";

describe("GameSetup", () => {
  it("renders title and section labels", () => {
    render(<GameSetup onStart={vi.fn()} />);
    expect(screen.getByText("New Game")).toBeDefined();
    expect(screen.getByText("Time Control")).toBeDefined();
    expect(screen.getByText("Difficulty")).toBeDefined();
    expect(screen.getByText("Play as")).toBeDefined();
  });

  it("renders the 4-step time control ladder", () => {
    render(<GameSetup onStart={vi.fn()} />);
    expect(screen.getByText("1 min")).toBeDefined();
    expect(screen.getByText("5 min + 3s")).toBeDefined();
    expect(screen.getByText("10 min")).toBeDefined();
    expect(screen.getByText("30 min")).toBeDefined();
  });

  it("renders the 3 named difficulty chips", () => {
    render(<GameSetup onStart={vi.fn()} />);
    expect(screen.getByText("Calm")).toBeDefined();
    // "Standard" label appears in both TC and difficulty — getAllByText guards uniqueness
    expect(screen.getAllByText("Standard").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Intense")).toBeDefined();
  });

  it("renders color picker", () => {
    render(<GameSetup onStart={vi.fn()} />);
    expect(screen.getByText("White")).toBeDefined();
    expect(screen.getByText("Black")).toBeDefined();
    expect(screen.getByText("Random")).toBeDefined();
  });

  it("calls onStart with config (timeControl + difficulty + playerColor)", () => {
    const onStart = vi.fn();
    render(<GameSetup onStart={onStart} />);
    fireEvent.click(screen.getByText("Start Game"));
    expect(onStart).toHaveBeenCalledTimes(1);
    const config = onStart.mock.calls[0]![0];
    expect(config.timeControl).toBeDefined();
    expect(config.timeControlKey).toBeDefined();
    expect(typeof config.difficulty).toBe("number");
    expect(["w", "b"]).toContain(config.playerColor);
  });

  it("emits the selected difficulty value when a chip is picked", () => {
    const onStart = vi.fn();
    render(<GameSetup onStart={onStart} />);
    fireEvent.click(screen.getByText("Intense"));
    fireEvent.click(screen.getByText("Start Game"));
    const config = onStart.mock.calls[0]![0];
    expect(config.difficulty).toBe(8);
  });
});
