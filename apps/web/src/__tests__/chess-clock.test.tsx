import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    if (key === "choosePromotion") return "Choose promotion piece";
    return key;
  },
}));

// We need to test the formatTime logic and rendering of ChessClock
// Since ChessClock is a pure component (no store dependency for logic),
// we can import and render it directly.

import ChessClock from "../components/chess/ChessClock";

describe("ChessClock", () => {
  it("renders label and time", () => {
    render(<ChessClock timeMs={300000} isActive={false} label="White" side="bottom" />);
    expect(screen.getByText("White")).toBeDefined();
    expect(screen.getByText("5:00")).toBeDefined();
  });

  it("formats time correctly — minutes and seconds", () => {
    render(<ChessClock timeMs={125000} isActive={true} label="P" side="top" />);
    expect(screen.getByText("2:05")).toBeDefined();
  });

  it("shows tenths below 10 seconds", () => {
    render(<ChessClock timeMs={9500} isActive={true} label="P" side="bottom" />);
    // 9.5s → 0:09.5
    expect(screen.getByText("0:09.5")).toBeDefined();
  });

  it("shows 0:00 when flagged (timeMs <= 0)", () => {
    render(<ChessClock timeMs={0} isActive={true} label="P" side="bottom" />);
    expect(screen.getByText("0:00")).toBeDefined();
  });

  it("shows 0:00 for negative time", () => {
    render(<ChessClock timeMs={-500} isActive={true} label="P" side="bottom" />);
    expect(screen.getByText("0:00")).toBeDefined();
  });

  it("has aria-live=polite for accessibility", () => {
    const { container } = render(
      <ChessClock timeMs={60000} isActive={true} label="Black" side="top" />
    );
    const el = container.querySelector("[aria-live='polite']");
    expect(el).not.toBeNull();
  });

  it("has correct aria-label with time", () => {
    const { container } = render(
      <ChessClock timeMs={60000} isActive={false} label="White" side="bottom" />
    );
    const el = container.querySelector("[aria-label]");
    expect(el?.getAttribute("aria-label")).toBe("White clock: 1:00");
  });

  it("applies animate-pulse class when critical (< 10s and active)", () => {
    const { container } = render(
      <ChessClock timeMs={5000} isActive={true} label="P" side="bottom" />
    );
    expect(container.innerHTML).toContain("animate-pulse");
  });

  it("does NOT animate-pulse when inactive even if low time", () => {
    const { container } = render(
      <ChessClock timeMs={5000} isActive={false} label="P" side="bottom" />
    );
    expect(container.innerHTML).not.toContain("animate-pulse");
  });

  it("reverses layout for top side", () => {
    const { container } = render(
      <ChessClock timeMs={60000} isActive={false} label="Opp" side="top" />
    );
    expect(container.innerHTML).toContain("flex-row-reverse");
  });
});
