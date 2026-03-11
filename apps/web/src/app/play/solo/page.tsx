"use client";

import { useCallback, useEffect } from "react";
import ChessBoard from "@/components/chess/ChessBoard";
import MoveHistory from "@/components/chess/MoveHistory";
import GameInfo from "@/components/chess/GameInfo";
import GameOverDialog from "@/components/chess/GameOverDialog";
import DifficultySelector from "@/components/chess/DifficultySelector";
import { useChessGame } from "@/hooks/useChessGame";
import { useStockfish } from "@/hooks/useStockfish";
import { useGameStore } from "@/stores/game-store";

export default function SoloPage() {
  const { makeMove, getLegalMovesForSquare, newGame, resign } = useChessGame();
  const playerColor = useGameStore((s) => s.playerColor);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const isThinking = useGameStore((s) => s.isThinking);
  const turn = useGameStore((s) => s.turn);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setShowGameOver = useGameStore((s) => s.setShowGameOver);
  const setMode = useGameStore((s) => s.setMode);

  // Set mode on mount
  useEffect(() => { setMode("solo"); }, [setMode]);

  // Stockfish integration — triggers AI moves automatically
  useStockfish({ makeMove });

  const isPlayerTurn = turn === playerColor;
  const boardDisabled = !isPlayerTurn || isThinking;

  const handleNewGame = useCallback(() => {
    newGame();
    setShowGameOver(false);
  }, [newGame, setShowGameOver]);

  const handleResign = useCallback(() => {
    if (!isGameOver && isPlayerTurn) {
      resign(playerColor);
    }
  }, [isGameOver, isPlayerTurn, resign, playerColor]);

  const handleFlipColor = useCallback(() => {
    const newColor = playerColor === "w" ? "b" : "w";
    setPlayerColor(newColor as "w" | "b");
    newGame();
  }, [playerColor, setPlayerColor, newGame]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row gap-4 p-4 max-w-6xl mx-auto">
      {/* Board — takes priority on mobile */}
      <div className="flex-1 flex items-start justify-center lg:items-center">
        <ChessBoard
          onMove={makeMove}
          getLegalMoves={getLegalMovesForSquare}
          disabled={boardDisabled}
        />
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        {/* Game status */}
        <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
          <GameInfo />
        </div>

        {/* Difficulty */}
        <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
          <DifficultySelector />
        </div>

        {/* Move history */}
        <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800 flex-1">
          <h3 className="text-sm font-medium text-zinc-400 mb-2">Moves</h3>
          <MoveHistory />
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <button
            onClick={handleNewGame}
            className="flex-1 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-colors text-sm"
          >
            New Game
          </button>
          <button
            onClick={handleFlipColor}
            className="py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg font-medium transition-colors text-sm"
            title="Switch sides"
          >
            Flip
          </button>
          <button
            onClick={handleResign}
            disabled={isGameOver || !isPlayerTurn}
            className="py-2.5 px-4 bg-red-900/50 hover:bg-red-800/50 text-red-400 rounded-lg font-medium transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Resign
          </button>
        </div>
      </div>

      {/* Game over dialog */}
      <GameOverDialog
        onNewGame={handleNewGame}
        onClose={() => setShowGameOver(false)}
      />
    </div>
  );
}
