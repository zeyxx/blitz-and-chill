"use client";

import { useTranslations } from "next-intl";
import { useGameStore } from "@/stores/game-store";
import { Modal, Button } from "@/components/ui";
import { useLocalPersonality } from "@/hooks/useLocalPersonality";

interface GameOverDialogProps {
  onNewGame: () => void;
  onClose: () => void;
  coachingContext?: "brilliant" | "blunder" | "time-trouble" | "missed-fork";
}

export default function GameOverDialog({ onNewGame, onClose, coachingContext }: GameOverDialogProps) {
  const t = useTranslations("game");
  const tCoaching = useTranslations("coachingPrescriptive");
  const showGameOver = useGameStore((s) => s.showGameOver);
  const result = useGameStore((s) => s.result);
  const endReason = useGameStore((s) => s.endReason);
  const playerColor = useGameStore((s) => s.playerColor);
  const personality = useLocalPersonality();

  const isWin =
    (playerColor === "w" && result === "white_win") ||
    (playerColor === "b" && result === "black_win");
  const isDraw = result === "draw";

  const title = isWin ? t("youWon") : isDraw ? t("draw") : t("youLost");

  const prescriptivePhrase = (() => {
    if (!coachingContext || !personality?.archetype.id) return null;
    try {
      const key = `${personality.archetype.id}.${coachingContext}` as Parameters<typeof tCoaching>[0];
      return tCoaching(key);
    } catch {
      return null;
    }
  })();

  return (
    <Modal open={showGameOver} onClose={onClose} className="w-full text-center space-y-4 animate-game-over">
      <h2 className={`text-2xl font-bold ${isWin ? "text-success" : isDraw ? "text-warning" : "text-danger"}`}>
        {title}
      </h2>
      <p className="text-muted">
        {endReason ? t(`reason.${endReason}`) : ""}
      </p>

      {prescriptivePhrase && (
        <p className="text-sm italic text-muted px-4 border-l-2 border-accent/30 text-left">
          {prescriptivePhrase}
        </p>
      )}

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
