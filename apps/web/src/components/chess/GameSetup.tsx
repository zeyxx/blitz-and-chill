"use client";

import { useState } from "react";
import { TIME_CONTROLS } from "@blitzchill/shared";
import type { TimeControl, PieceColor } from "@blitzchill/shared";

interface GameSetupProps {
  onStart: (config: {
    timeControl: TimeControl;
    timeControlKey: string;
    difficulty: number;
    playerColor: PieceColor;
  }) => void;
}

const DIFFICULTY_LABELS: Record<number, string> = {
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

const TC_ENTRIES = Object.entries(TIME_CONTROLS);

export default function GameSetup({ onStart }: GameSetupProps) {
  const [selectedTC, setSelectedTC] = useState("blitz_5_3");
  const [difficulty, setDifficulty] = useState(3);
  const [playerColor, setPlayerColor] = useState<PieceColor | "random">("w");

  const handleStart = () => {
    const tc = TIME_CONTROLS[selectedTC];
    if (!tc) return;
    const color: PieceColor =
      playerColor === "random"
        ? (Math.random() < 0.5 ? "w" : "b")
        : playerColor;
    onStart({ timeControl: tc, timeControlKey: selectedTC, difficulty, playerColor: color });
  };

  return (
    <div className="max-w-lg mx-auto space-y-8 p-6">
      <h2 className="text-2xl font-bold text-white text-center">New Game</h2>

      {/* Time Control */}
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
          Time Control
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {TC_ENTRIES.map(([key, tc]) => (
            <button
              key={key}
              onClick={() => setSelectedTC(key)}
              className={`py-2.5 px-2 rounded-lg text-sm font-medium transition-all border ${
                selectedTC === key
                  ? "bg-green-600 border-green-500 text-white shadow-lg shadow-green-600/20"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:border-zinc-600"
              }`}
            >
              <div className="font-semibold">{tc.label.split(" ")[0]}</div>
              <div className="text-xs opacity-70">{tc.preset}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Difficulty */}
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
          AI Difficulty
        </h3>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">Level {difficulty}</span>
            <span className="text-white font-medium">
              {DIFFICULTY_LABELS[difficulty]}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={difficulty}
            onChange={(e) => setDifficulty(parseInt(e.target.value))}
            className="w-full accent-green-500 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-zinc-600">
            <span>Beginner</span>
            <span>Maximum</span>
          </div>
        </div>
      </section>

      {/* Player Color */}
      <section className="space-y-3">
        <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
          Play as
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {([
            { value: "w" as const, label: "White", icon: "♔" },
            { value: "b" as const, label: "Black", icon: "♚" },
            { value: "random" as const, label: "Random", icon: "🎲" },
          ]).map(({ value, label, icon }) => (
            <button
              key={value}
              onClick={() => setPlayerColor(value)}
              className={`py-3 rounded-lg text-sm font-medium transition-all border ${
                playerColor === value
                  ? "bg-green-600 border-green-500 text-white"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <div className="text-2xl mb-1">{icon}</div>
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Start Button */}
      <button
        onClick={handleStart}
        className="w-full py-3.5 bg-green-600 hover:bg-green-500 text-white rounded-lg font-semibold text-lg transition-colors"
      >
        Start Game
      </button>
    </div>
  );
}
