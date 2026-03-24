"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useTranslations } from "next-intl";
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
import { usePreferencesStore } from "@/stores/preferences-store";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { useCoaching } from "@/hooks/useCoaching";
import type { TimeControl, PieceColor, MoveData } from "@blitzchill/shared";

export default function SoloPage() {
  const t = useTranslations();
  const [gameStarted, setGameStarted] = useState(false);
  const [timeControl, setTimeControl] = useState<TimeControl | null>(null);

  const { makeMove: rawMakeMove, getLegalMovesForSquare, isPromotion, newGame, endGame } = useChessGame();
  const playerColor = useGameStore((s) => s.playerColor);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const isThinking = useGameStore((s) => s.isThinking);
  const turn = useGameStore((s) => s.turn);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setShowGameOver = useGameStore((s) => s.setShowGameOver);
  const setMode = useGameStore((s) => s.setMode);
  const setStockfishLevel = useGameStore((s) => s.setStockfishLevel);
  const autoQueen = usePreferencesStore((s) => s.autoQueen);
  const confirmResign = usePreferencesStore((s) => s.confirmResign);

  // Clock
  const clock = useClock(timeControl);
  const clockStartedRef = useRef(false);

  // Resign confirmation state
  const [confirmingResign, setConfirmingResign] = useState(false);

  // Promotion state
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);

  // Sound effects
  useSoundEffects();

  // Coaching
  const { classifications, hintMove, isEvaluating, requestHint, coachingMode } = useCoaching();

  // Set mode on mount
  useEffect(() => { setMode("solo"); }, [setMode]);

  // Wrap makeMove to integrate clock switching and promotion
  const makeMove = useCallback(
    (move: MoveData): boolean => {
      const success = rawMakeMove(move);
      if (success && timeControl) {
        if (!clockStartedRef.current) {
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

  // Handle promotion: intercept pawn promotion moves via chess.js flags
  const handleMove = useCallback(
    (move: MoveData): boolean => {
      if (move.promotion) {
        return makeMove(move);
      }

      if (isPromotion(move)) {
        if (autoQueen) {
          return makeMove({ ...move, promotion: "q" });
        }
        setPendingPromotion({ from: move.from, to: move.to });
        return false;
      }

      return makeMove(move);
    },
    [makeMove, isPromotion, autoQueen]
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

  // Stockfish integration — only active when game is in progress
  useStockfish({ makeMove, enabled: gameStarted });

  // Handle clock timeout → game over
  useEffect(() => {
    if (clock.flagged && !isGameOver) {
      endGame(clock.flagged, "timeout");
    }
  }, [clock.flagged, isGameOver, endGame]);

  // Stop clock when game ends
  useEffect(() => {
    if (isGameOver) {
      clock.pause();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- clock.pause is stable (useCallback with no deps), including clock object causes infinite loop
  }, [isGameOver]);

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
    if (isGameOver) return;
    if (confirmResign) {
      setConfirmingResign(true);
    } else {
      endGame(playerColor, "resignation");
    }
  }, [isGameOver, endGame, playerColor, confirmResign]);

  const doResign = useCallback(() => {
    setConfirmingResign(false);
    endGame(playerColor, "resignation");
  }, [endGame, playerColor]);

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
              label={topSide === "w" ? t("solo.white") : t("solo.blackAi")}
              side="top"
            />
          </div>
        )}

        <ChessBoard
          onMove={handleMove}
          getLegalMoves={getLegalMovesForSquare}
          disabled={boardDisabled}
          hintArrow={hintMove}
        />

        {/* Player clock (bottom) */}
        {timeControl && (
          <div className="w-full max-w-[min(100vw,80vh)]">
            <ChessClock
              timeMs={bottomSide === "w" ? clock.whiteMs : clock.blackMs}
              isActive={clock.activeSide === bottomSide}
              label={bottomSide === "w" ? t("solo.white") : t("solo.blackAi")}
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
          <h3 className="text-sm font-medium text-muted mb-2">{t("game.moves")}</h3>
          <MoveHistory classifications={coachingMode !== "off" ? classifications : undefined} />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleNewGame}
            className="flex-1 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors text-sm"
          >
            {t("game.newGame")}
          </button>
          {coachingMode === "hints" && (
            <button
              onClick={requestHint}
              disabled={isGameOver || isThinking || isEvaluating}
              className="py-2.5 px-4 bg-accent/10 hover:bg-accent/20 text-accent rounded-lg font-medium transition-colors text-sm border border-accent/30 disabled:opacity-30 disabled:cursor-not-allowed"
              title={t("solo.hint")}
            >
              {isEvaluating ? "..." : t("solo.hint")}
            </button>
          )}
          <button
            onClick={handleFlipColor}
            className="py-2.5 px-4 bg-card hover:opacity-80 text-muted rounded-lg font-medium transition-colors text-sm border border-card-border"
            title={t("solo.switchSides")}
          >
            {t("solo.flip")}
          </button>
          <button
            onClick={handleResign}
            disabled={isGameOver}
            className="py-2.5 px-4 bg-danger-muted hover:bg-danger/20 text-danger rounded-lg font-medium transition-colors text-sm disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {t("game.resign")}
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

      {/* Resign confirmation dialog */}
      {confirmingResign && (
        <div
          className="fixed inset-0 bg-background/60 backdrop-blur-sm z-50 flex items-center justify-center"
          onClick={() => setConfirmingResign(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-card rounded-xl p-6 max-w-sm shadow-2xl border border-card-border mx-4"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === "Escape") setConfirmingResign(false); }}
          >
            <p className="text-sm mb-4">{t("game.resign")}?</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setConfirmingResign(false)}
                className="px-3 py-1.5 text-sm text-muted hover:text-foreground transition-colors"
              >
                {t("online.cancel")}
              </button>
              <button
                onClick={doResign}
                className="px-3 py-1.5 text-sm bg-danger text-white rounded-md hover:opacity-90 transition-opacity"
              >
                {t("game.resign")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game over dialog */}
      <GameOverDialog
        onNewGame={handleNewGame}
        onClose={() => setShowGameOver(false)}
      />
    </div>
  );
}
