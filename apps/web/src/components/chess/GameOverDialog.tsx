"use client";

import { useTranslations } from "next-intl";
import { useGameStore } from "@/stores/game-store";
import { Modal, Button } from "@/components/ui";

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

  const isWin =
    (playerColor === "w" && result === "white_win") ||
    (playerColor === "b" && result === "black_win");
  const isDraw = result === "draw";

  const title = isWin ? t("youWon") : isDraw ? t("draw") : t("youLost");

  return (
    <Modal open={showGameOver} onClose={onClose} className="w-full text-center space-y-4 animate-game-over">
      <h2 className={`text-2xl font-bold ${isWin ? "text-success" : isDraw ? "text-warning" : "text-danger"}`}>
        {title}
      </h2>
      <p className="text-muted">
        {endReason ? t(`reason.${endReason}`) : ""}
      </p>

      <div className="flex gap-3 justify-center pt-2">
        <Button variant="primary" onClick={onNewGame}>
          {t("newGame")}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          {t("review")}
        </Button>
      </div>
    </Modal>
  );
}
