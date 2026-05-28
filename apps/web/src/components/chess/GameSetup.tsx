"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { TIME_CONTROLS } from "@blitzchill/shared";
import type { TimeControl, PieceColor } from "@blitzchill/shared";

export interface GameSetupConfig {
  timeControl: TimeControl;
  timeControlKey: string;
  difficulty: number;
  playerColor: PieceColor;
}

interface GameSetupProps {
  onStart: (config: GameSetupConfig) => void;
}

type TcKey = keyof typeof TIME_CONTROLS;

type TcOption = {
  key: TcKey;
  duration: string;
  vibeKey: "tcQuick" | "tcStandard" | "tcChill" | "tcLong";
};

const TC_OPTIONS: TcOption[] = [
  { key: "bullet_1_0", duration: "1 min", vibeKey: "tcQuick" },
  { key: "blitz_5_3", duration: "5 min + 3s", vibeKey: "tcStandard" },
  { key: "rapid_10_0", duration: "10 min", vibeKey: "tcChill" },
  { key: "classical_30_0", duration: "30 min", vibeKey: "tcLong" },
];

type DifficultyOption = {
  value: number;
  labelKey: "difficultyBeginner" | "difficultyEasy" | "difficultyCalm" | "difficultyHard" | "difficultyIntense";
  descKey:
    | "difficultyBeginnerDesc"
    | "difficultyEasyDesc"
    | "difficultyCalmDesc"
    | "difficultyHardDesc"
    | "difficultyIntenseDesc";
};

const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  { value: 1, labelKey: "difficultyBeginner", descKey: "difficultyBeginnerDesc" },
  { value: 3, labelKey: "difficultyEasy", descKey: "difficultyEasyDesc" },
  { value: 5, labelKey: "difficultyCalm", descKey: "difficultyCalmDesc" },
  { value: 7, labelKey: "difficultyHard", descKey: "difficultyHardDesc" },
  {
    value: 8,
    labelKey: "difficultyIntense",
    descKey: "difficultyIntenseDesc",
  },
];

type ColorChoice = PieceColor | "random";

const COLOR_OPTIONS: { value: ColorChoice; labelKey: "white" | "black" | "random" }[] = [
  { value: "w", labelKey: "white" },
  { value: "b", labelKey: "black" },
  { value: "random", labelKey: "random" },
];

export default function GameSetup({ onStart }: GameSetupProps) {
  const t = useTranslations("setup");
  const [selectedTC, setSelectedTC] = useState<TcKey>("blitz_5_3");
  const [difficulty, setDifficulty] = useState(3);
  const [colorChoice, setColorChoice] = useState<ColorChoice>("w");

  const handleStart = () => {
    const tc = TIME_CONTROLS[selectedTC];
    if (!tc) return;
    const playerColor: PieceColor =
      colorChoice === "random" ? (Math.random() < 0.5 ? "w" : "b") : colorChoice;
    onStart({ timeControl: tc, timeControlKey: selectedTC, difficulty, playerColor });
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "clamp(28px, 5vh, 44px)",
        maxWidth: 720,
        width: "100%",
        textAlign: "center",
        padding: "clamp(20px, 4vh, 32px) clamp(16px, 4vw, 32px)",
      }}
    >
      <h1 className="t-h1" style={{ margin: 0 }}>
        {t("title")}
      </h1>

      <Section label={t("timeControl")}>
        <Picker role="radiogroup" ariaLabel={t("timeControl")}>
          {TC_OPTIONS.map((opt) => {
            const active = selectedTC === opt.key;
            return (
              <Chip
                key={opt.key}
                active={active}
                onClick={() => setSelectedTC(opt.key)}
                ariaChecked={active}
              >
                <ChipPrimary>{opt.duration}</ChipPrimary>
                <ChipSub active={active}>{t(opt.vibeKey)}</ChipSub>
              </Chip>
            );
          })}
        </Picker>
      </Section>

      <Section label={t("aiDifficulty")}>
        <Picker role="radiogroup" ariaLabel={t("aiDifficulty")}>
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.value;
            return (
              <Chip
                key={opt.value}
                active={active}
                onClick={() => setDifficulty(opt.value)}
                ariaChecked={active}
              >
                <ChipPrimary>{t(opt.labelKey)}</ChipPrimary>
                <ChipSub active={active}>{t(opt.descKey)}</ChipSub>
              </Chip>
            );
          })}
        </Picker>
      </Section>

      <Section label={t("playAs")}>
        <Picker role="radiogroup" ariaLabel={t("playAs")}>
          {COLOR_OPTIONS.map((opt) => {
            const active = colorChoice === opt.value;
            return (
              <Chip
                key={opt.value}
                active={active}
                onClick={() => setColorChoice(opt.value)}
                ariaChecked={active}
              >
                <ChipPrimary>{t(opt.labelKey)}</ChipPrimary>
              </Chip>
            );
          })}
        </Picker>
      </Section>

      <button onClick={handleStart} className="bc-btn-solid">
        {t("startGame")}
      </button>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        width: "100%",
      }}
    >
      <span
        className="t-label"
        style={{
          color: "var(--bc-fg-quiet)",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          fontSize: 11,
        }}
      >
        {label}
      </span>
      {children}
    </section>
  );
}

function Picker({
  role,
  ariaLabel,
  children,
}: {
  role: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={role}
      aria-label={ariaLabel}
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
        gap: 10,
        width: "100%",
      }}
    >
      {children}
    </div>
  );
}

function Chip({
  active,
  onClick,
  ariaChecked,
  children,
}: {
  active: boolean;
  onClick: () => void;
  ariaChecked: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      role="radio"
      aria-checked={ariaChecked}
      onClick={onClick}
      style={{
        padding: "16px 10px",
        background: active ? "var(--bc-amber-500)" : "transparent",
        color: active ? "var(--bc-forest-950)" : "var(--bc-fg)",
        border: `1px solid ${active ? "var(--bc-amber-500)" : "var(--bc-rule)"}`,
        borderRadius: 0,
        cursor: "pointer",
        transition:
          "background var(--bc-t-micro) var(--bc-ease), border-color var(--bc-t-micro) var(--bc-ease), color var(--bc-t-micro) var(--bc-ease)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        fontFamily: "inherit",
      }}
    >
      {children}
    </button>
  );
}

function ChipPrimary({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontFamily: "var(--bc-font-display)",
        fontSize: 22,
        lineHeight: 1.1,
        fontWeight: 500,
        letterSpacing: "-0.005em",
      }}
    >
      {children}
    </span>
  );
}

function ChipSub({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className="t-label"
      style={{
        color: active ? "var(--bc-forest-950)" : "var(--bc-fg-quiet)",
        fontSize: 10,
      }}
    >
      {children}
    </span>
  );
}
