export interface ThemeColors {
  /** Page background */
  background: string;
  /** Default text */
  foreground: string;
  /** Primary accent color */
  accent: string;
  /** Accent foreground (text on accent) */
  accentForeground: string;
  /** Card/panel background */
  card: string;
  /** Card border */
  cardBorder: string;
  /** Muted text */
  muted: string;
  /** Light chess squares */
  chessLight: string;
  /** Dark chess squares */
  chessDark: string;
  /** Last move highlight */
  chessHighlight: string;
}

export interface Theme {
  name: string;
  label: string;
  colors: ThemeColors;
}

export const themes = {
  "dark-gold": {
    name: "dark-gold",
    label: "Dark Gold",
    colors: {
      background: "#09090b",
      foreground: "#fafafa",
      accent: "#d4a017",
      accentForeground: "#09090b",
      card: "#18181b",
      cardBorder: "#27272a",
      muted: "#a1a1aa",
      chessLight: "#e8d5a8",
      chessDark: "#b58863",
      chessHighlight: "rgba(212, 160, 23, 0.4)",
    },
  },
  "light-classic": {
    name: "light-classic",
    label: "Light Classic",
    colors: {
      background: "#fafaf9",
      foreground: "#1c1917",
      accent: "#b45309",
      accentForeground: "#fafaf9",
      card: "#ffffff",
      cardBorder: "#e7e5e4",
      muted: "#78716c",
      chessLight: "#edeed1",
      chessDark: "#779952",
      chessHighlight: "rgba(180, 83, 9, 0.3)",
    },
  },
  "midnight-blue": {
    name: "midnight-blue",
    label: "Midnight Blue",
    colors: {
      background: "#020617",
      foreground: "#f8fafc",
      accent: "#38bdf8",
      accentForeground: "#020617",
      card: "#0f172a",
      cardBorder: "#1e293b",
      muted: "#94a3b8",
      chessLight: "#cbd5e1",
      chessDark: "#475569",
      chessHighlight: "rgba(56, 189, 248, 0.3)",
    },
  },
} as const satisfies Record<string, Theme>;

export type ThemeName = keyof typeof themes;

export const themeNames = Object.keys(themes) as ThemeName[];

export const DEFAULT_THEME: ThemeName = "dark-gold";
