"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { themes, themeNames } from "@/lib/themes/registry";
import type { ThemeName } from "@/lib/themes/registry";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations("theme");
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const currentIndex = themeNames.indexOf(theme as ThemeName);
  const nextIndex = (currentIndex + 1) % themeNames.length;
  const nextTheme = themeNames[nextIndex]!;
  const currentTheme = themes[theme as ThemeName] ?? themes["dark-gold"];

  return (
    <button
      onClick={() => setTheme(nextTheme)}
      className="p-2 rounded-lg text-sm transition-colors hover:opacity-80"
      style={{ color: currentTheme.colors.accent }}
      title={t("switchTo", { theme: themes[nextTheme].label })}
      aria-label={t("currentTheme", { theme: currentTheme.label })}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    </button>
  );
}
