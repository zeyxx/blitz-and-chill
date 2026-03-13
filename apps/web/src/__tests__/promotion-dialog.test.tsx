import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      choosePromotion: "Choose promotion piece",
      promoteTo: "Promote to",
      queen: "Queen",
      rook: "Rook",
      bishop: "Bishop",
      knight: "Knight",
      promoteToLabel: `Promote to ${params?.piece ?? ""}`,
    };
    return map[key] ?? key;
  },
}));

import PromotionDialog from "../components/chess/PromotionDialog";

describe("PromotionDialog", () => {
  const defaultProps = {
    isOpen: true,
    color: "w" as const,
    onSelect: vi.fn(),
    onCancel: vi.fn(),
  };

  it("renders nothing when closed", () => {
    const { container } = render(<PromotionDialog {...defaultProps} isOpen={false} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders dialog when open", () => {
    render(<PromotionDialog {...defaultProps} />);
    expect(screen.getByRole("dialog")).toBeDefined();
  });

  it("has aria-modal=true", () => {
    render(<PromotionDialog {...defaultProps} />);
    expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
  });

  it("shows 4 promotion buttons", () => {
    render(<PromotionDialog {...defaultProps} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBe(4);
  });

  it("calls onSelect with piece type when clicked", () => {
    const onSelect = vi.fn();
    render(<PromotionDialog {...defaultProps} onSelect={onSelect} />);
    // Click first button (queen)
    fireEvent.click(screen.getAllByRole("button")[0]!);
    expect(onSelect).toHaveBeenCalledWith("q");
  });

  it("calls onSelect with knight for last button", () => {
    const onSelect = vi.fn();
    render(<PromotionDialog {...defaultProps} onSelect={onSelect} />);
    fireEvent.click(screen.getAllByRole("button")[3]!);
    expect(onSelect).toHaveBeenCalledWith("n");
  });

  it("calls onCancel when backdrop clicked", () => {
    const onCancel = vi.fn();
    render(<PromotionDialog {...defaultProps} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("shows white pieces when color=w", () => {
    render(<PromotionDialog {...defaultProps} color="w" />);
    // White queen unicode: ♕ (U+2655)
    expect(screen.getByText("\u2655")).toBeDefined();
  });

  it("shows black pieces when color=b", () => {
    render(<PromotionDialog {...defaultProps} color="b" />);
    // Black queen unicode: ♛ (U+265B)
    expect(screen.getByText("\u265B")).toBeDefined();
  });

  it("has aria-labels for accessibility", () => {
    render(<PromotionDialog {...defaultProps} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]!.getAttribute("aria-label")).toBe("Promote to Queen");
  });
});
