"use client";

import { useTranslations } from "next-intl";
import type { AnalysisPreset, AnalysisStatus, AnalysisProgress } from "@blitzchill/shared";
import { ANALYSIS_PRESETS } from "@blitzchill/shared";

interface AnalysisControlsProps {
  preset: AnalysisPreset;
  status: AnalysisStatus;
  progress: AnalysisProgress;
  showEvalBar: boolean;
  showEvalGraph: boolean;
  showEngineLines: boolean;
  showAnnotations: boolean;
  onChangePreset: (preset: AnalysisPreset) => void;
  onStart: () => void;
  onCancel: () => void;
  onToggleEvalBar: () => void;
  onToggleEvalGraph: () => void;
  onToggleEngineLines: () => void;
  onToggleAnnotations: () => void;
}

const PRESET_KEYS: AnalysisPreset[] = ["quick", "precise", "deep"];

export default function AnalysisControls({
  preset,
  status,
  progress,
  showEvalBar,
  showEvalGraph,
  showEngineLines,
  showAnnotations,
  onChangePreset,
  onStart,
  onCancel,
  onToggleEvalBar,
  onToggleEvalGraph,
  onToggleEngineLines,
  onToggleAnnotations,
}: AnalysisControlsProps) {
  const t = useTranslations("analysis");

  const isRunning = status === "running" || status === "initializing";
  const isComplete = status === "complete";
  const progressPercent = progress.total > 0
    ? Math.round((progress.current / progress.total) * 100)
    : 0;

  return (
    <div className="space-y-3">
      {/* Preset selector + action button */}
      <div className="flex items-center gap-2">
        {!isComplete && (
          <div className="flex rounded-lg border border-card-border overflow-hidden">
            {PRESET_KEYS.map((key) => (
              <button
                key={key}
                onClick={() => onChangePreset(key)}
                disabled={isRunning}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  preset === key
                    ? "bg-accent text-accent-foreground"
                    : "bg-card text-muted hover:text-foreground"
                } disabled:opacity-50`}
              >
                {t(`preset.${key}`)}
                <span className="ml-1 text-[10px] opacity-60">
                  d{ANALYSIS_PRESETS[key].depth}
                </span>
              </button>
            ))}
          </div>
        )}

        {!isRunning && !isComplete && (
          <button
            onClick={onStart}
            className="px-4 py-1.5 bg-accent text-accent-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-colors"
          >
            {t("analyze")}
          </button>
        )}

        {isRunning && (
          <button
            onClick={onCancel}
            className="px-4 py-1.5 bg-danger-muted text-danger rounded-lg text-sm font-medium hover:opacity-90 transition-colors"
          >
            {t("cancel")}
          </button>
        )}
      </div>

      {/* Progress bar */}
      {isRunning && (
        <div className="space-y-1">
          <div className="h-1.5 bg-card-border rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-[10px] text-muted">
            {t("progress", { current: progress.current, total: progress.total })}
          </p>
        </div>
      )}

      {/* Toggles (only show when analysis is complete) */}
      {isComplete && (
        <div className="flex flex-wrap gap-2">
          <ToggleButton active={showEvalBar} onClick={onToggleEvalBar} label={t("evalBar")} />
          <ToggleButton active={showEvalGraph} onClick={onToggleEvalGraph} label={t("evalGraph")} />
          <ToggleButton active={showEngineLines} onClick={onToggleEngineLines} label={t("lines")} />
          <ToggleButton active={showAnnotations} onClick={onToggleAnnotations} label={t("annotations")} />
        </div>
      )}
    </div>
  );
}

function ToggleButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
        active
          ? "bg-accent/15 text-accent border-accent/30"
          : "bg-card text-muted border-card-border"
      }`}
    >
      {label}
    </button>
  );
}
