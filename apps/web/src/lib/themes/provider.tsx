"use client";

import { ThemeProvider as NextThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { themeNames, DEFAULT_THEME } from "./registry";

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <NextThemeProvider
      attribute="data-theme"
      defaultTheme={DEFAULT_THEME}
      themes={[...themeNames]}
      disableTransitionOnChange={false}
      storageKey="blitzchill-theme"
    >
      {children}
    </NextThemeProvider>
  );
}
