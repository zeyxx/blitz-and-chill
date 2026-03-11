"use client";

import { useGameStore } from "@/stores/game-store";

interface GameOverDialogProps {
  onNewGame: () => void;
  onClose: () => void;
}

export default function GameOverDialog({ onNewGame, onClose }: GameOverDialogProps) {
  const showGameOver = useGameStore((s) => s.showGameOver);
  const result = useGameStore((s) => s.result);
  const endReason = useGameStore((s) => s.endReason);
  const playerColor = useGameStore((s) => s.playerColor);

  if (!showGameOver) return null;

  const isWin =
    (playerColor === "w" && result === "white_win") ||
    (playerColor === "b" && result === "black_win");
  const isDraw = result === "draw";

  const title = isWin ? "You won!" : isDraw ? "Draw" : "You lost";
  const emoji = isWin ? "🏆" : isDraw ? "🤝" : "💀";

  const formatReason = (reason: string | null): string => {
    if (!reason) return "";
    const map: Record<string, string> = {
      checkmate: "by checkmate",
      stalemate: "by stalemate",
      resignation: "by resignation",
      timeout: "on time",
      draw_agreement: "by agreement",
      insufficient_material: "insufficient material",
      threefold_repetition: "threefold repetition",
      fifty_move_rule: "50-move rule",
    };
    return map[reason] ?? reason;
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-800 rounded-xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
        <div className="text-4xl">{emoji}</div>
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        <p className="text-zinc-400">{formatReason(endReason)}</p>

        <div className="flex gap-3 justify-center pt-2">
          <button
            onClick={onNewGame}
            className="px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-colors"
          >
            New Game
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 rounded-lg font-medium transition-colors"
          >
            Review
          </button>
        </div>
      </div>
    </div>
  );
}
