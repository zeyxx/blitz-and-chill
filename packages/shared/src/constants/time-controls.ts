import type { TimeControl } from "../types/game";

export const TIME_CONTROLS: Record<string, TimeControl> = {
  "bullet_1_0": { base: 60, increment: 0, label: "1+0 Bullet", preset: "bullet" },
  "bullet_1_1": { base: 60, increment: 1, label: "1+1 Bullet", preset: "bullet" },
  "bullet_2_1": { base: 120, increment: 1, label: "2+1 Bullet", preset: "bullet" },
  "blitz_3_0": { base: 180, increment: 0, label: "3+0 Blitz", preset: "blitz" },
  "blitz_3_2": { base: 180, increment: 2, label: "3+2 Blitz", preset: "blitz" },
  "blitz_5_0": { base: 300, increment: 0, label: "5+0 Blitz", preset: "blitz" },
  "blitz_5_3": { base: 300, increment: 3, label: "5+3 Blitz", preset: "blitz" },
  "rapid_10_0": { base: 600, increment: 0, label: "10+0 Rapid", preset: "rapid" },
  "rapid_10_5": { base: 600, increment: 5, label: "10+5 Rapid", preset: "rapid" },
  "rapid_15_10": { base: 900, increment: 10, label: "15+10 Rapid", preset: "rapid" },
  "classical_30_0": { base: 1800, increment: 0, label: "30+0 Classical", preset: "classical" },
  "classical_30_20": { base: 1800, increment: 20, label: "30+20 Classical", preset: "classical" },
} as const;

export const DEFAULT_TIME_CONTROL = TIME_CONTROLS["blitz_5_3"];
