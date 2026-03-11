"use client";

import { useGameStore } from "@/stores/game-store";

const PIECE_SYMBOLS: Record<string, string> = {
  p: "♟", n: "♞", b: "♝", r: "♜", q: "♛",
};

export default function GameInfo() {
  const turn = useGameStore((s) => s.turn);
  const isCheck = useGameStore((s) => s.isCheck);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const result = useGameStore((s) => s.result);
  const endReason = useGameStore((s) => s.endReason);
  const isThinking = useGameStore((s) => s.isThinking);
  const captured = useGameStore((s) => s.captured);
  const moves = useGameStore((s) => s.moves);

  const formatEndReason = (reason: string | null): string => {
    if (!reason) return "";
    return reason.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const formatResult = (res: string | null): string => {
    if (res === "white_win") return "White wins";
    if (res === "black_win") return "Black wins";
    if (res === "draw") return "Draw";
    return "";
  };

  return (
    <div className="space-y-3">
      {/* Status */}
      <div className="text-center">
        {isGameOver ? (
          <div>
            <div className="text-lg font-bold text-amber-400">
              {formatResult(result)}
            </div>
            <div className="text-sm text-zinc-400">
              {formatEndReason(endReason)}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <div
              className={`w-3 h-3 rounded-full ${
                turn === "w" ? "bg-white" : "bg-zinc-800 border border-zinc-600"
              }`}
            />
            <span className="text-sm text-zinc-300">
              {turn === "w" ? "White" : "Black"} to move
              {isCheck && <span className="text-red-400 ml-1 font-semibold">— Check!</span>}
            </span>
            {isThinking && (
              <span className="text-xs text-blue-400 animate-pulse">Thinking...</span>
            )}
          </div>
        )}
      </div>

      {/* Captured pieces */}
      <div className="flex justify-between px-2 text-lg">
        <div className="flex gap-0.5" title="Captured by White">
          {captured.w.map((p, i) => (
            <span key={i} className="opacity-70">{PIECE_SYMBOLS[p] ?? p}</span>
          ))}
        </div>
        <div className="flex gap-0.5" title="Captured by Black">
          {captured.b.map((p, i) => (
            <span key={i} className="opacity-70">{PIECE_SYMBOLS[p] ?? p}</span>
          ))}
        </div>
      </div>

      {/* Move count */}
      <div className="text-xs text-zinc-500 text-center">
        Move {Math.ceil(moves.length / 2)} · {moves.length} half-moves
      </div>
    </div>
  );
}
