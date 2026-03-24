"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { themes, themeNames } from "@/lib/themes/registry";
import type { ThemeName } from "@/lib/themes/registry";
import { usePreferencesStore } from "@/stores/preferences-store";
import type { CoachingMode } from "@/stores/preferences-store";

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-4 py-3 cursor-pointer group">
      <div className="flex-1 min-w-0">
        <span className="text-sm font-medium">{label}</span>
        {description && (
          <p className="text-xs text-muted mt-0.5">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
          checked ? "bg-accent" : "bg-card-border"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-foreground shadow-sm transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}

function VolumeSlider({
  value,
  onChange,
  label,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className={`py-3 ${disabled ? "opacity-40 pointer-events-none" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted font-mono">{value}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none bg-card-border accent-accent cursor-pointer"
      />
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">
        {title}
      </h2>
      <div className="bg-card rounded-lg border border-card-border px-4 divide-y divide-card-border">
        {children}
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const t = useTranslations("settings");
  const { theme, setTheme } = useTheme();
  const prefs = usePreferencesStore();
  const [mounted, setMounted] = useState(false);
  const [showReset, setShowReset] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">{t("title")}</h1>
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-card rounded-lg" />
          <div className="h-32 bg-card rounded-lg" />
          <div className="h-32 bg-card rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t("title")}</h1>

      {/* Appearance */}
      <Section title={t("appearance")}>
        <div className="py-3">
          <span className="text-sm font-medium">{t("theme")}</span>
          <p className="text-xs text-muted mt-0.5 mb-2">
            {t("themeDescription")}
          </p>
          <div className="flex gap-2">
            {themeNames.map((name) => {
              const th = themes[name];
              const active = theme === name;
              return (
                <button
                  key={name}
                  onClick={() => setTheme(name)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-card-border text-muted hover:text-foreground hover:border-foreground/20"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-card-border"
                    style={{ backgroundColor: th.colors.accent }}
                  />
                  {th.label}
                </button>
              );
            })}
          </div>
        </div>
      </Section>

      {/* Board */}
      <Section title={t("board")}>
        <Toggle
          checked={prefs.boardCoordinates}
          onChange={prefs.setBoardCoordinates}
          label={t("boardCoordinates")}
          description={t("boardCoordinatesDescription")}
        />
        <Toggle
          checked={prefs.pieceAnimation}
          onChange={prefs.setPieceAnimation}
          label={t("pieceAnimation")}
          description={t("pieceAnimationDescription")}
        />
      </Section>

      {/* Sound */}
      <Section title={t("sound")}>
        <Toggle
          checked={prefs.soundEnabled}
          onChange={prefs.setSoundEnabled}
          label={t("soundEnabled")}
          description={t("soundEnabledDescription")}
        />
        <VolumeSlider
          value={prefs.soundVolume}
          onChange={prefs.setSoundVolume}
          label={t("soundVolume")}
          disabled={!prefs.soundEnabled}
        />
      </Section>

      {/* Gameplay */}
      <Section title={t("gameplay")}>
        <Toggle
          checked={prefs.autoQueen}
          onChange={prefs.setAutoQueen}
          label={t("autoQueen")}
          description={t("autoQueenDescription")}
        />
        <Toggle
          checked={prefs.confirmResign}
          onChange={prefs.setConfirmResign}
          label={t("confirmResign")}
          description={t("confirmResignDescription")}
        />
      </Section>

      {/* Coaching */}
      <Section title={t("coaching")}>
        <div className="py-3">
          <span className="text-sm font-medium">{t("coachingMode")}</span>
          <p className="text-xs text-muted mt-0.5 mb-2">
            {t("coachingDescription")}
          </p>
          <div className="flex gap-2">
            {([
              { value: "off" as CoachingMode, label: t("coachingOff") },
              { value: "silent" as CoachingMode, label: t("coachingSilent"), desc: t("coachingSilentDescription") },
              { value: "hints" as CoachingMode, label: t("coachingHints"), desc: t("coachingHintsDescription") },
            ]).map(({ value, label, desc }) => {
              const active = prefs.coachingMode === value;
              return (
                <button
                  key={value}
                  onClick={() => prefs.setCoachingMode(value)}
                  className={`flex-1 px-3 py-2 rounded-md text-xs font-medium border transition-colors text-left ${
                    active
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-card-border text-muted hover:text-foreground hover:border-foreground/20"
                  }`}
                >
                  <div>{label}</div>
                  {desc && <div className="text-[10px] opacity-70 mt-0.5">{desc}</div>}
                </button>
              );
            })}
          </div>
        </div>
      </Section>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted">{t("saved")}</p>
        <button
          onClick={() => setShowReset(true)}
          className="text-xs text-muted hover:text-foreground transition-colors"
        >
          {t("resetAll")}
        </button>
      </div>

      {/* Reset confirmation */}
      {showReset && (
        <div
          className="fixed inset-0 bg-background/60 backdrop-blur-sm z-50 flex items-center justify-center"
          onClick={() => setShowReset(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowReset(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-card rounded-xl p-6 max-w-sm shadow-2xl border border-card-border mx-4"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={() => {}}
          >
            <p className="text-sm mb-4">{t("resetConfirm")}</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowReset(false)}
                className="px-3 py-1.5 text-sm text-muted hover:text-foreground transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                onClick={() => {
                  prefs.reset();
                  setShowReset(false);
                }}
                className="px-3 py-1.5 text-sm bg-accent text-accent-foreground rounded-md hover:opacity-90 transition-opacity"
              >
                {t("reset")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
