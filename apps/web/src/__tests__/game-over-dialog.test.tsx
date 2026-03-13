import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      youWon: "You won!",
      youLost: "You lost",
      draw: "Draw",
      newGame: "New Game",
      review: "Review",
      "reason.checkmate": "by checkmate",
      "reason.resignation": "by resignation",
      "reason.timeout": "on time",
    };
    return map[key] ?? key;
  },
}));

let storeState = {
  showGameOver: true,
  result: "white_win" as string | null,
  endReason: "checkmate" as string | null,
  playerColor: "w" as string,
};

vi.mock("@/stores/game-store", () => ({
  useGameStore: (selector: (s: any) => any) => selector(storeState),
}));

import GameOverDialog from "../components/chess/GameOverDialog";

describe("GameOverDialog", () => {
  const defaultProps = {
    onNewGame: vi.fn(),
    onClose: vi.fn(),
  };

  it("renders nothing when showGameOver is false", () => {
    storeState = { ...storeState, showGameOver: false };
    const { container } = render(<GameOverDialog {...defaultProps} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows win message for white winner as white player", () => {
    storeState = { showGameOver: true, result: "white_win", endReason: "checkmate", playerColor: "w" };
    render(<GameOverDialog {...defaultProps} />);
    expect(screen.getByText("You won!")).toBeDefined();
    expect(screen.getByText("by checkmate")).toBeDefined();
  });

  it("shows loss message for white winner as black player", () => {
    storeState = { showGameOver: true, result: "white_win", endReason: "resignation", playerColor: "b" };
    render(<GameOverDialog {...defaultProps} />);
    expect(screen.getByText("You lost")).toBeDefined();
  });

  it("shows draw message", () => {
    storeState = { showGameOver: true, result: "draw", endReason: "timeout", playerColor: "w" };
    render(<GameOverDialog {...defaultProps} />);
    expect(screen.getByText("Draw")).toBeDefined();
  });

  it("has dialog role and aria-modal", () => {
    storeState = { showGameOver: true, result: "white_win", endReason: "checkmate", playerColor: "w" };
    render(<GameOverDialog {...defaultProps} />);
    expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
  });

  it("calls onNewGame when New Game clicked", () => {
    storeState = { showGameOver: true, result: "white_win", endReason: "checkmate", playerColor: "w" };
    const onNewGame = vi.fn();
    render(<GameOverDialog {...defaultProps} onNewGame={onNewGame} />);
    fireEvent.click(screen.getByText("New Game"));
    expect(onNewGame).toHaveBeenCalled();
  });

  it("calls onClose when Review clicked", () => {
    storeState = { showGameOver: true, result: "white_win", endReason: "checkmate", playerColor: "w" };
    const onClose = vi.fn();
    render(<GameOverDialog {...defaultProps} onClose={onClose} />);
    fireEvent.click(screen.getByText("Review"));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when backdrop clicked", () => {
    storeState = { showGameOver: true, result: "white_win", endReason: "checkmate", playerColor: "w" };
    const onClose = vi.fn();
    render(<GameOverDialog {...defaultProps} onClose={onClose} />);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalled();
  });

  it("shows black_win as win for black player", () => {
    storeState = { showGameOver: true, result: "black_win", endReason: "checkmate", playerColor: "b" };
    render(<GameOverDialog {...defaultProps} />);
    expect(screen.getByText("You won!")).toBeDefined();
  });
});
