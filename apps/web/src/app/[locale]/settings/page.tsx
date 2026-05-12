"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { themes, themeNames } from "@/lib/themes/registry";
import type { ThemeName } from "@/lib/themes/registry";
import { usePreferencesStore } from "@/stores/preferences-store";
import type { CoachingMode } from "@/stores/preferences-store";
import { useOnboardingStore } from "@/stores/onboarding-store";
import { isAnalyticsOptedOut, setAnalyticsOptOut } from "@/lib/analytics/track";
import { Modal, Button, Toggle, Section } from "@/components/ui";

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

function AnalyticsToggle({ label, description }: { label: string; description: string }) {
  const [enabled, setEnabled] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setEnabled(!isAnalyticsOptedOut());
    setHydrated(true);
  }, []);

  if (!hydrated) return null;

  return (
    <Toggle
      label={label}
      description={description}
      checked={enabled}
      onChange={(checked) => {
        setAnalyticsOptOut(!checked);
        setEnabled(checked);
      }}
    />
  );
}

export default function SettingsPage() {
  const t = useTranslations("settings");
  const { theme, setTheme } = useTheme();
  const prefs = usePreferencesStore();
  const onboarding = useOnboardingStore();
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
        <Toggle
          checked={prefs.zenMode}
          onChange={prefs.setZenMode}
          label={t("zenMode")}
          description={t("zenModeDescription")}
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

      {/* Anonymous Analytics */}
      <Section title={t("analytics")}>
        <p className="text-xs text-muted mb-3 px-1">{t("analyticsDesc")}</p>
        <AnalyticsToggle label={t("analyticsEnabled")} description={t("analyticsToggleDesc")} />
      </Section>

      {/* Actions */}
      <div className="bg-card rounded-lg border border-card-border px-4 divide-y divide-card-border">
        {onboarding.welcomeSeen && (
          <button
            onClick={() => {
              useOnboardingStore.setState({ welcomeSeen: false, moveTipSeen: false });
              localStorage.removeItem("bc_onboarding_done");
              localStorage.removeItem("bc_save_nudge_dismissed");
            }}
            className="w-full flex items-center justify-between py-3 text-sm text-muted hover:text-foreground transition-colors"
          >
            <span>{t("resetOnboarding")}</span>
            <span className="text-xs opacity-50">{"\u203A"}</span>
          </button>
        )}
        <button
          onClick={() => setShowReset(true)}
          className="w-full flex items-center justify-between py-3 text-sm text-danger/70 hover:text-danger transition-colors"
        >
          <span>{t("resetAll")}</span>
          <span className="text-xs opacity-50">{"\u203A"}</span>
        </button>
      </div>

      <p className="text-xs text-muted text-center mt-2">{t("saved")}</p>

      {/* Reset confirmation */}
      <Modal open={showReset} onClose={() => setShowReset(false)}>
        <p className="text-sm mb-4">{t("resetConfirm")}</p>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => setShowReset(false)}>
            {t("cancel")}
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => { prefs.reset(); setShowReset(false); }}
          >
            {t("reset")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
