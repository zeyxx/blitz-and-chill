import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import DisconnectBanner from "../components/chess/DisconnectBanner";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    if (key === "opponentDisconnected") return "Opponent disconnected...";
    if (key === "timeoutIn") return `Timeout in ${params?.seconds}s`;
    return key;
  },
}));

describe("DisconnectBanner", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders with role=alert for accessibility", () => {
    render(<DisconnectBanner gracePeriodMs={30000} />);
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("displays the opponent disconnected message", () => {
    render(<DisconnectBanner gracePeriodMs={30000} />);
    expect(screen.getByText("Opponent disconnected...")).toBeDefined();
  });

  it("shows initial countdown from grace period", () => {
    render(<DisconnectBanner gracePeriodMs={30000} />);
    expect(screen.getByText("30")).toBeDefined();
    expect(screen.getByText("Timeout in 30s")).toBeDefined();
  });

  it("counts down over time", () => {
    render(<DisconnectBanner gracePeriodMs={10000} />);
    expect(screen.getByText("10")).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText("7")).toBeDefined();
    expect(screen.getByText("Timeout in 7s")).toBeDefined();
  });

  it("reaches zero and stays at zero", () => {
    render(<DisconnectBanner gracePeriodMs={5000} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.getByText("0")).toBeDefined();
    expect(screen.getByText("Timeout in 0s")).toBeDefined();
  });

  it("renders SVG countdown circle", () => {
    const { container } = render(<DisconnectBanner gracePeriodMs={30000} />);
    const circles = container.querySelectorAll("circle");
    expect(circles.length).toBe(2); // background + progress
  });
});
