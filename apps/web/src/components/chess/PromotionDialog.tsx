"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

interface PromotionDialogProps {
  isOpen: boolean;
  color: "w" | "b";
  onSelect: (piece: "q" | "r" | "b" | "n") => void;
  onCancel: () => void;
}

const PIECE_KEYS = [
  { type: "q" as const, key: "queen",  white: "\u2655", black: "\u265B" },
  { type: "r" as const, key: "rook",   white: "\u2656", black: "\u265C" },
  { type: "b" as const, key: "bishop", white: "\u2657", black: "\u265D" },
  { type: "n" as const, key: "knight", white: "\u2658", black: "\u265E" },
];

export default function PromotionDialog({
  isOpen,
  color,
  onSelect,
  onCancel,
}: PromotionDialogProps) {
  const t = useTranslations("game");
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancel();
      }
    },
    [onCancel]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={t("choosePromotion")}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="bg-card rounded-xl p-4 shadow-2xl border border-card-border"
      >
        <p className="text-sm text-muted text-center mb-3">{t("promoteTo")}</p>
        <div className="flex gap-2">
          {PIECE_KEYS.map(({ type, key, white, black }) => {
            const label = t(key);
            return (
              <button
                key={type}
                onClick={() => onSelect(type)}
                className="w-16 h-16 flex items-center justify-center text-4xl bg-card-border hover:bg-muted/30 rounded-lg transition-colors"
                title={label}
                aria-label={t("promoteToLabel", { piece: label })}
              >
                {color === "w" ? white : black}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
