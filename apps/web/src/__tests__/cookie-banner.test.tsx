import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      notice: "This site uses a session cookie.",
      learnMore: "Learn more",
      dismiss: "Got it",
    };
    return map[key] ?? key;
  },
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: any) => <a href={href} {...props}>{children}</a>,
}));

import CookieBanner from "../components/layout/CookieBanner";

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    clear: () => { store = {}; },
  };
})();

Object.defineProperty(window, "localStorage", { value: localStorageMock });

describe("CookieBanner", () => {
  beforeEach(() => {
    localStorageMock.clear();
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
  });

  it("renders when not dismissed", () => {
    render(<CookieBanner />);
    expect(screen.getByText("This site uses a session cookie.")).toBeDefined();
    expect(screen.getByText("Got it")).toBeDefined();
  });

  it("hides after dismiss click", () => {
    render(<CookieBanner />);
    fireEvent.click(screen.getByText("Got it"));
    expect(localStorageMock.setItem).toHaveBeenCalledWith("cookie-notice-dismissed", "1");
    expect(screen.queryByText("This site uses a session cookie.")).toBeNull();
  });
});
