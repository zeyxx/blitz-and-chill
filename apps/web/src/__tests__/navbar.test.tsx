import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mockReplace = vi.fn();

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      playSolo: "Play Solo",
      leaderboard: "Leaderboard",
      switchLang: "Switch language",
      privacy: "Privacy",
    };
    return map[key] ?? key;
  },
  useLocale: () => "en",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
  usePathname: () => "/",
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock("./ThemeToggle", () => ({
  default: () => <button>Theme</button>,
}));

vi.mock("@/components/auth/UserMenu", () => ({
  default: () => <button>User</button>,
}));

import Navbar from "../components/layout/Navbar";

// Simulate mobile viewport by checking the hamburger is rendered
describe("Navbar mobile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders hamburger button with aria-label", () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText("Menu");
    expect(hamburger).toBeDefined();
  });

  it("toggles mobile menu on hamburger click", () => {
    render(<Navbar />);
    const hamburger = screen.getByLabelText("Menu");

    // Menu should not be open initially (only desktop links visible, mobile hidden via CSS)
    expect(hamburger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(hamburger);
    expect(hamburger.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(hamburger);
    expect(hamburger.getAttribute("aria-expanded")).toBe("false");
  });
});
