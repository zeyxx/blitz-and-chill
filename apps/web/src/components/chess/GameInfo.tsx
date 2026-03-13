"use client";

import { useTranslations } from "next-intl";
import { useGameStore } from "@/stores/game-store";

// Uses root-scoped translations to access both "game" and "solo" namespaces

const PIECE_SYMBOLS: Record<string, string> = {
  p: "\u265F", n: "\u265E", b: "\u265D", r: "\u265C", q: "\u265B",
};

export default function GameInfo() {
  const t = useTranslations();
  const turn = useGameStore((s) => s.turn);
  const isCheck = useGameStore((s) => s.isCheck);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const result = useGameStore((s) => s.result);
  const endReason = useGameStore((s) => s.endReason);
  const isThinking = useGameStore((s) => s.isThinking);
  const captured = useGameStore((s) => s.captured);
  const moveCount = useGameStore((s) => s.moves.length);

  const formatResult = (res: string | null): string => {
    if (res === "white_win") return t("game.whiteWins");
    if (res === "black_win") return t("game.blackWins");
    if (res === "draw") return t("game.draw");
    return "";
  };

  return (
    <div className="space-y-3">
      {/* Status */}
      <div className="text-center">
        {isGameOver ? (
          <div>
            <div className="text-lg font-bold text-accent">
              {formatResult(result)}
            </div>
            <div className="text-sm text-muted">
              {endReason ? t(`game.reason.${endReason}`) : ""}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <div
              className={`w-3 h-3 rounded-full border border-card-border ${
                turn === "w" ? "bg-foreground" : "bg-card"
              }`}
            />
            <span className="text-sm text-foreground">
              {turn === "w" ? t("game.whiteToMove") : t("game.blackToMove")}
              {isCheck && <span className="text-danger ml-1 font-semibold">— {t("game.check")}</span>}
            </span>
            {isThinking && (
              <span className="text-xs text-accent animate-pulse">{t("solo.thinking")}</span>
            )}
          </div>
        )}
      </div>

      {/* Captured pieces */}
      <div className="flex justify-between px-2 text-lg">
        <div className="flex gap-0.5" title={t("game.capturedByWhite")}>
          {captured.w.map((p, i) => (
            <span key={i} className="opacity-70">{PIECE_SYMBOLS[p] ?? p}</span>
          ))}
        </div>
        <div className="flex gap-0.5" title={t("game.capturedByBlack")}>
          {captured.b.map((p, i) => (
            <span key={i} className="opacity-70">{PIECE_SYMBOLS[p] ?? p}</span>
          ))}
        </div>
      </div>

      {/* Move count */}
      <div className="text-xs text-muted text-center">
        {t("game.moveCounter", { move: Math.ceil(moveCount / 2), halfMoves: moveCount })}
      </div>
    </div>
  );
}
