"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useChessGame } from "@/hooks/useChessGame";
import { useStockfish } from "@/hooks/useStockfish";
import { useClock } from "@/hooks/useClock";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { useCoaching } from "@/hooks/useCoaching";
import { useMoveReplay } from "@/hooks/useMoveReplay";
import { useMoveExplore } from "@/hooks/useMoveExplore";
import { useGameStore } from "@/stores/game-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { buildLocalCompletedGame } from "@/lib/chess-personality/local-games/record-on-transition";
import { trackEvent } from "@/lib/analytics/track";
import type { TimeControl, PieceColor, MoveData } from "@blitzchill/shared";

export interface GameStartConfig {
  timeControl: TimeControl;
  timeControlKey: string;
  difficulty: number;
  playerColor: PieceColor;
}

/**
 * Composition hook for solo play.
 * Orchestrates: chess engine, Stockfish AI, clock, sound, coaching, promotion, resign.
 * The solo page becomes a thin UI shell that delegates all logic here.
 */
export function useSoloGame() {
  const [gameStarted, setGameStarted] = useState(false);
  const [timeControl, setTimeControl] = useState<TimeControl | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string } | null>(null);
  const [confirmingResign, setConfirmingResign] = useState(false);
  const [illegalMoveError, setIllegalMoveError] = useState<string | null>(null);

  // Chess engine
  const { makeMove: rawMakeMove, getLegalMovesForSquare, isPromotion, getIllegalMoveReason, newGame, endGame } = useChessGame();

  // Game store
  const playerColor = useGameStore((s) => s.playerColor);
  const recordIllegalMove = useGameStore((s) => s.recordIllegalMove);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const isThinking = useGameStore((s) => s.isThinking);
  const turn = useGameStore((s) => s.turn);
  const moves = useGameStore((s) => s.moves);
  const result = useGameStore((s) => s.result);
  const endReason = useGameStore((s) => s.endReason);
  const stockfishLevel = useGameStore((s) => s.stockfishLevel);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setShowGameOver = useGameStore((s) => s.setShowGameOver);
  const setMode = useGameStore((s) => s.setMode);
  const setStockfishLevel = useGameStore((s) => s.setStockfishLevel);
  const setBoardOrientation = useGameStore((s) => s.setBoardOrientation);

  // Preferences
  const autoQueen = usePreferencesStore((s) => s.autoQueen);
  const confirmResignPref = usePreferencesStore((s) => s.confirmResign);
  const coachingMode = usePreferencesStore((s) => s.coachingMode);
  const setCoachingMode = usePreferencesStore((s) => s.setCoachingMode);

  // Clock
  const clock = useClock(timeControl);
  const clockStartedRef = useRef(false);

  // Persistence gate — tracks previous isGameOver value to detect false→true transition
  const prevGameOverRef = useRef(false);

  // Local games store
  const recordGame = useLocalGamesStore((s) => s.recordGame);

  // Move replay
  const moveReplay = useMoveReplay(moves);

  // Move exploration
  const moveExplore = useMoveExplore();

  // Sound + Coaching
  useSoundEffects();
  const coaching = useCoaching();

  // Set mode on mount
  useEffect(() => { setMode("solo"); }, [setMode]);

  type CoachingContext = "brilliant" | "blunder" | "time-trouble" | "missed-fork";
  const coachingContext = (() => {
    if (!isGameOver) return undefined;
    if (endReason === "timeout") return "time-trouble" as CoachingContext;
    const vals = [...coaching.classifications.values()];
    if (vals.some((v) => v.classification === "brilliant")) return "brilliant" as CoachingContext;
    if (vals.some((v) => v.classification === "blunder")) return "blunder" as CoachingContext;
    return "missed-fork" as CoachingContext;
  })();

  // Move with clock integration
  const handleIllegalMove = useCallback(
    (reason: string) => {
      setIllegalMoveError(reason);
      // Clear error after 2 seconds
      setTimeout(() => setIllegalMoveError(null), 2000);
    },
    [],
  );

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
    [rawMakeMove, timeControl, clock, turn],
  );

  // Commit a move expected to be playable now. A rejection here is a GENUINE
  // illegal attempt (never a pending promotion — that path returns early in
  // handleMove): record it (POH C6, log-only) and surface the explanatory
  // reason. Fires for both click and drag, since both enter via handleMove.
  const finishMove = useCallback(
    (move: MoveData): boolean => {
      const success = makeMove(move);
      if (!success) {
        recordIllegalMove();
        handleIllegalMove(getIllegalMoveReason(move));
      }
      return success;
    },
    [makeMove, recordIllegalMove, handleIllegalMove, getIllegalMoveReason],
  );

  // Move handler with promotion detection
  const handleMove = useCallback(
    (move: MoveData): boolean => {
      if (move.promotion) return finishMove(move);
      if (isPromotion(move)) {
        if (autoQueen) return finishMove({ ...move, promotion: "q" });
        // Legal move pending a promotion choice — open the dialog, not illegal.
        setPendingPromotion({ from: move.from, to: move.to });
        return false;
      }
      return finishMove(move);
    },
    [finishMove, isPromotion, autoQueen],
  );

  const handlePromotionSelect = useCallback(
    (piece: "q" | "r" | "b" | "n") => {
      if (pendingPromotion) {
        makeMove({ ...pendingPromotion, promotion: piece });
        setPendingPromotion(null);
      }
    },
    [pendingPromotion, makeMove],
  );

  // Stockfish AI
  useStockfish({ makeMove, enabled: gameStarted });

  // Auto-exit replay when player makes a move
  useEffect(() => {
    if (moveReplay.isReplaying && moves.length > 0) {
      moveReplay.exitReplay();
    }
  }, [moves.length]); // When moves change, exit replay

  // Clock timeout → game over
  useEffect(() => {
    if (clock.flagged && !isGameOver) endGame(clock.flagged, "timeout");
  }, [clock.flagged, isGameOver, endGame]);

  // Stop clock when game ends
  useEffect(() => {
    if (isGameOver) clock.pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGameOver]);

  // Persist completed game to local-games store on false→true transition only
  useEffect(() => {
    if (isGameOver && !prevGameOverRef.current) {
      const game = buildLocalCompletedGame(
        { isGameOver, moves, result, endReason, playerColor, stockfishLevel },
        Date.now(),
        crypto.randomUUID(),
      );
      recordGame(game);
      trackEvent("game_completed", {
        endReason: endReason ?? "unknown",
        moves: moves.length,
        stockfishLevel,
      });
    }
    prevGameOverRef.current = isGameOver;
  }, [isGameOver, moves, result, endReason, playerColor, stockfishLevel, recordGame]);

  const isPlayerTurn = turn === playerColor;
  const boardDisabled = !isPlayerTurn || isThinking || pendingPromotion !== null;

  const handleStart = useCallback(
    (config: GameStartConfig) => {
      setTimeControl(config.timeControl);
      setStockfishLevel(config.difficulty);
      setPlayerColor(config.playerColor);
      newGame();
      clockStartedRef.current = false;
      setGameStarted(true);
    },
    [setStockfishLevel, setPlayerColor, newGame],
  );

  // Skip GameSetup: start directly vs bot L1, no clock, coaching ON
  const autoStartOnboarding = useCallback(() => {
    setTimeControl(null);
    setStockfishLevel(1);
    setPlayerColor("w");
    if (coachingMode === "off") setCoachingMode("hints");
    newGame();
    clockStartedRef.current = false;
    setGameStarted(true);
  }, [setStockfishLevel, setPlayerColor, newGame, coachingMode, setCoachingMode]);

  const handleNewGame = useCallback(() => {
    setGameStarted(false);
    setShowGameOver(false);
    clock.reset();
    clockStartedRef.current = false;
    newGame();
  }, [newGame, setShowGameOver, clock]);

  const handleResign = useCallback(() => {
    if (isGameOver) return;
    if (confirmResignPref) {
      setConfirmingResign(true);
    } else {
      endGame(playerColor, "resignation");
    }
  }, [isGameOver, endGame, playerColor, confirmResignPref]);

  const doResign = useCallback(() => {
    setConfirmingResign(false);
    endGame(playerColor, "resignation");
  }, [endGame, playerColor]);

  const handleFlipBoard = useCallback(() => {
    const currentOrientation = useGameStore.getState().boardOrientation;
    setBoardOrientation(currentOrientation === "white" ? "black" : "white");
  }, [setBoardOrientation]);

  return {
    // State
    gameStarted,
    timeControl,
    pendingPromotion,
    confirmingResign,
    playerColor,
    isGameOver,
    isThinking,
    boardDisabled,
    clock,
    illegalMoveError,

    // Coaching
    coaching,
    coachingContext,

    // Replay
    ...moveReplay,

    // Explore
    ...moveExplore,

    // Actions
    handleMove,
    handlePromotionSelect,
    handleStart,
    autoStartOnboarding,
    handleNewGame,
    handleResign,
    doResign,
    handleFlipBoard,
    handleIllegalMove,
    setConfirmingResign,
    setShowGameOver,
    setPendingPromotion,
    getLegalMovesForSquare,
    getIllegalMoveReason,
  };
}
