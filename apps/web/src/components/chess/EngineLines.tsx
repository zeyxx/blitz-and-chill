"use client";

import { useTranslations } from "next-intl";
import type { PVLine } from "@blitzchill/shared";

interface EngineLinesProps {
  lines: PVLine[];
}

/**
 * Displays the top engine lines (principal variations) for the current position.
 */
export default function EngineLines({ lines }: EngineLinesProps) {
  const t = useTranslations("analysis");

  if (lines.length === 0) {
    return (
      <div className="text-xs text-muted p-2">{t("noLines")}</div>
    );
  }

  return (
    <div className="space-y-1">
      <h4 className="text-xs font-medium text-muted">{t("engineLines")}</h4>
      {lines.map((line) => (
        <div
          key={line.pvIndex}
          className="flex items-center gap-2 text-xs font-mono bg-background/50 rounded px-2 py-1"
        >
          <span className="font-bold text-accent min-w-[3rem]">
            {formatLineScore(line)}
          </span>
          <span className="text-foreground/80 truncate">
            {line.moves.slice(0, 8).join(" ")}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatLineScore(line: PVLine): string {
  const { score } = line;
  if (score.type === "mate") {
    return `M${score.value > 0 ? "+" : ""}${score.value}`;
  }
  const pawns = score.value / 100;
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
}
