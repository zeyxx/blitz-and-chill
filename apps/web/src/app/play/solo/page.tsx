"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import ChessBoard from "@/components/chess/ChessBoard";
import ChessClock from "@/components/chess/ChessClock";
import MoveHistory from "@/components/chess/MoveHistory";
import GameInfo from "@/components/chess/GameInfo";
import GameOverDialog from "@/components/chess/GameOverDialog";
import GameSetup from "@/components/chess/GameSetup";
import PromotionDialog from "@/components/chess/PromotionDialog";
import { useChessGame } from "@/hooks/useChessGame";
import { useStockfish } from "@/hooks/useStockfish";
import { useClock } from "@/hooks/useClock";
import { useGameStore } from "@/stores/game-store";
import type { TimeControl, PieceColor, MoveData } from "@blitzchill/shared";

export default function SoloPage() {
  const [gameStarted, setGameStarted] = useState(false);
  const [timeControl, setTimeControl] = useState<TimeControl | null>(null);

  const { makeMove: rawMakeMove, getLegalMovesForSquare, newGame, resign } = useChessGame();
  const playerColor = useGameStore((s) => s.playerColor);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const isThinking = useGameStore((s) => s.isThinking);
  const turn = useGameStore((s) => s.turn);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setShowGameOver = useGameStore((s) => s.setShowGameOver);
  const setMode = useGameStore((s) => s.setMode);
  const setStockfishLevel = useGameStore((s) => s.setStockfishLevel);

  // Clock
  const clock = useClock(timeControl);
  const clockStartedRef = useRef(false);

  // Promotion state
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);

  // Set mode on mount
  useEffect(() => { setMode("solo"); }, [setMode]);

  // Wrap makeMove to integrate clock switching and promotion
  const makeMove = useCallback(
    (move: MoveData): boolean => {
      const success = rawMakeMove(move);
      if (success && timeControl) {
        if (!clockStartedRef.current) {
          // Start clock on first move
          clock.start(turn === "w" ? "b" : "w");
          clockStartedRef.current = true;
        } else {
          clock.switchTurn();
        }
      }
      return success;
    },
    [rawMakeMove, timeControl, clock, turn]
  );

  // Handle promotion: intercept pawn-to-8th-rank moves
  const handleMove = useCallback(
    (move: MoveData): boolean => {
      // If promotion is already specified (e.g. from AI), just make the move
      if (move.promotion) {
        return makeMove(move);
      }

      // Detect promotion need (pawn reaching last rank)
      const fromRank = move.from[1];
      const toRank = move.to[1];
      const isSecondRank = fromRank === "7" && toRank === "8";
      const isSeventhRank = fromRank === "2" && toRank === "1";

      if (isSecondRank || isSeventhRank) {
        // Check if piece at source is a pawn (via legal moves containing promotion)
        const legalMoves = getLegalMovesForSquare(move.from);
        if (legalMoves.includes(move.to)) {
          // Show promotion dialog
          setPendingPromotion({ from: move.from, to: move.to });
          return false; // Don't make the move yet
        }
      }

      return makeMove(move);
    },
    [makeMove, getLegalMovesForSquare]
  );

  const handlePromotionSelect = useCallback(
    (piece: "q" | "r" | "b" | "n") => {
      if (pendingPromotion) {
        makeMove({ ...pendingPromotion, promotion: piece });
        setPendingPromotion(null);
      }
    },
    [pendingPromotion, makeMove]
  );

  // Stockfish integration
  useStockfish({ makeMove });

  // Handle clock timeout → game over
  useEffect(() => {
    if (clock.flagged && !isGameOver) {
      const loser = clock.flagged;
      resign(loser);
    }
  }, [clock.flagged, isGameOver, resign]);

  // Stop clock when game ends
  useEffect(() => {
    if (isGameOver) {
      clock.pause();
    }
  }, [isGameOver, clock]);

  const isPlayerTurn = turn === playerColor;
  const boardDisabled = !isPlayerTurn || isThinking || pendingPromotion !== null;

  const handleStart = useCallback(
    (config: {
      timeControl: TimeControl;
      timeControlKey: string;
      difficulty: number;
      playerColor: PieceColor;
    }) => {
      setTimeControl(config.timeControl);
      setStockfishLevel(config.difficulty);
      setPlayerColor(config.playerColor);
      newGame();
      clockStartedRef.current = false;
      setGameStarted(true);
    },
    [setStockfishLevel, setPlayerColor, newGame]
  );

  const handleNewGame = useCallback(() => {
    setGameStarted(false);
    setShowGameOver(false);
    clock.reset();
    clockStartedRef.current = false;
    newGame();
  }, [newGame, setShowGameOver, clock]);

  const handleResign = useCallback(() => {
    if (!isGameOver && isPlayerTurn) {
      resign(playerColor);
    }
  }, [isGameOver, isPlayerTurn, resign, playerColor]);

  const handleFlipColor = useCallback(() => {
    const newColor = playerColor === "w" ? "b" : "w";
    setPlayerColor(newColor as "w" | "b");
    clock.reset();
    clockStartedRef.current = false;
    newGame();
  }, [playerColor, setPlayerColor, newGame, clock]);

  // Pre-game setup screen
  if (!gameStarted) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <GameSetup onStart={handleStart} />
      </div>
    );
  }

  // Determine which side is on top/bottom based on board orientation
  const topSide = playerColor === "w" ? "b" : "w";
  const bottomSide = playerColor === "w" ? "w" : "b";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row gap-4 p-4 max-w-6xl mx-auto">
      {/* Board column with clocks */}
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        {/* Opponent clock (top) */}
        {timeControl && (
          <div className="w-full max-w-[min(100vw,80vh)]">
            <ChessClock
              timeMs={topSide === "w" ? clock.whiteMs : clock.blackMs}
              isActive={clock.activeSide === topSide}
              label={topSide === "w" ? "White" : "Black (AI)"}
              side="top"
            />
          </div>
        )}

        <ChessBoard
          onMove={handleMove}
          getLegalMoves={getLegalMovesForSquare}
          disabled={boardDisabled}
        />

        {/* Player clock (bottom) */}
        {timeControl && (
          <div className="w-full max-w-[min(100vw,80vh)]">
            <ChessClock
              timeMs={bottomSide === "w" ? clock.whiteMs : clock.blackMs}
              isActive={clock.activeSide === bottomSide}
              label={bottomSide === "w" ? "White" : "Black"}
              side="bottom"
            />
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        <div className="bg-card rounded-xl p-4 border border-card-border">
          <GameInfo />
        </div>

        <div className="bg-card rounded-xl p-4 border border-card-border flex-1">
          <h3 className="text-sm font-medium text-muted mb-2">Moves</h3>
          <MoveHistory />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleNewGame}
            className="flex-1 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-colors text-sm"
          >
            New Game
          </button>
          <button
            onClick={handleFlipColor}
            className="py-2.5 px-4 bg-card hover:opacity-80 text-muted rounded-lg font-medium transition-colors text-sm border border-card-border"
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

      {/* Promotion dialog */}
      <PromotionDialog
        isOpen={pendingPromotion !== null}
        color={playerColor}
        onSelect={handlePromotionSelect}
        onCancel={() => setPendingPromotion(null)}
      />

      {/* Game over dialog */}
      <GameOverDialog
        onNewGame={handleNewGame}
        onClose={() => setShowGameOver(false)}
      />
    </div>
  );
}
