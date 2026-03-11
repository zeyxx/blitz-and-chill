"use client";

import { useCallback, useEffect, useRef } from "react";

interface PromotionDialogProps {
  isOpen: boolean;
  color: "w" | "b";
  onSelect: (piece: "q" | "r" | "b" | "n") => void;
  onCancel: () => void;
}

const PIECES: { type: "q" | "r" | "b" | "n"; label: string; white: string; black: string }[] = [
  { type: "q", label: "Queen",  white: "♕", black: "♛" },
  { type: "r", label: "Rook",   white: "♖", black: "♜" },
  { type: "b", label: "Bishop", white: "♗", black: "♝" },
  { type: "n", label: "Knight", white: "♘", black: "♞" },
];

export default function PromotionDialog({
  isOpen,
  color,
  onSelect,
  onCancel,
}: PromotionDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus trap: focus the dialog when it opens
  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  // Escape key to cancel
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
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-800 rounded-xl p-4 shadow-2xl"
      >
        <p className="text-sm text-zinc-400 text-center mb-3">Promote to</p>
        <div className="flex gap-2">
          {PIECES.map(({ type, label, white, black }) => (
            <button
              key={type}
              onClick={() => onSelect(type)}
              className="w-16 h-16 flex items-center justify-center text-4xl bg-zinc-700 hover:bg-zinc-600 rounded-lg transition-colors"
              title={label}
              aria-label={`Promote to ${label}`}
            >
              {color === "w" ? white : black}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
