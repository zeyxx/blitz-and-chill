"use client";

import { useGameStore } from "@/stores/game-store";

const LEVEL_LABELS: Record<number, string> = {
  1: "Beginner",
  2: "Casual",
  3: "Easy",
  4: "Intermediate",
  5: "Club",
  6: "Strong",
  7: "Advanced",
  8: "Expert",
  9: "Master",
  10: "Maximum",
};

export default function DifficultySelector() {
  const level = useGameStore((s) => s.stockfishLevel);
  const setLevel = useGameStore((s) => s.setStockfishLevel);

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-400">AI Difficulty</span>
        <span className="text-white font-medium">
          {level} — {LEVEL_LABELS[level]}
        </span>
      </div>
      <input
        type="range"
        min={1}
        max={10}
        value={level}
        onChange={(e) => setLevel(parseInt(e.target.value))}
        className="w-full accent-green-500 cursor-pointer"
      />
      <div className="flex justify-between text-xs text-zinc-600">
        <span>Beginner</span>
        <span>Maximum</span>
      </div>
    </div>
  );
}
