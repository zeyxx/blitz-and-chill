"use client";

import { useTranslations } from "next-intl";
import { useGameStore } from "@/stores/game-store";

interface GameOverDialogProps {
  onNewGame: () => void;
  onClose: () => void;
}

export default function GameOverDialog({ onNewGame, onClose }: GameOverDialogProps) {
  const t = useTranslations("game");
  const showGameOver = useGameStore((s) => s.showGameOver);
  const result = useGameStore((s) => s.result);
  const endReason = useGameStore((s) => s.endReason);
  const playerColor = useGameStore((s) => s.playerColor);

  if (!showGameOver) return null;

  const isWin =
    (playerColor === "w" && result === "white_win") ||
    (playerColor === "b" && result === "black_win");
  const isDraw = result === "draw";

  const title = isWin ? t("youWon") : isDraw ? t("draw") : t("youLost");

  return (
    <div
      className="fixed inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-card rounded-xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl border border-card-border animate-game-over"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
        tabIndex={-1}
      >
        <h2 className={`text-2xl font-bold ${isWin ? "text-success" : isDraw ? "text-warning" : "text-danger"}`}>
          {title}
        </h2>
        <p className="text-muted">
          {endReason ? t(`reason.${endReason}`) : ""}
        </p>

        <div className="flex gap-3 justify-center pt-2">
          <button
            onClick={onNewGame}
            className="px-6 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors"
          >
            {t("newGame")}
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-card-border hover:bg-muted/30 text-foreground rounded-lg font-medium transition-colors"
          >
            {t("review")}
          </button>
        </div>
      </div>
    </div>
  );
}
