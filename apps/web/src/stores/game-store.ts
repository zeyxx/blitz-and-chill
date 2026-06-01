"use client";

import { create } from "zustand";
import type { PieceColor, GameMode, MoveRecord, GameResult, EndReason } from "@blitzchill/shared";
import type { CapturedPieces } from "@/lib/chess/engine";

interface GameSlice {
  // Game config
  mode: GameMode;
  stockfishLevel: number;
  playerColor: PieceColor;

  // Board state
  fen: string;
  turn: PieceColor;
  isCheck: boolean;
  isGameOver: boolean;
  result: GameResult | null;
  endReason: EndReason | null;
  lastMove: { from: string; to: string } | null;

  // Move history
  moves: MoveRecord[];
  captured: CapturedPieces;

  // Behavioral telemetry (POH C6) — count of illegal move attempts this game.
  // Log-only: a beginner-onboarding UX signal + a weak humanity tell (engines
  // never attempt illegal moves). Never gates, never uploaded.
  illegalMoveAttempts: number;

  // UI state
  boardOrientation: "white" | "black";
  isThinking: boolean; // Stockfish computing
  showGameOver: boolean;
  selectedSquare: string | null;

  // Actions
  setMode: (mode: GameMode) => void;
  setStockfishLevel: (level: number) => void;
  setPlayerColor: (color: PieceColor) => void;
  updateFromEngine: (state: {
    fen: string;
    turn: PieceColor;
    isCheck: boolean;
    isGameOver: boolean;
    result: GameResult | null;
    endReason: EndReason | null;
    moves: MoveRecord[];
    captured: CapturedPieces;
    lastMove: { from: string; to: string } | null;
  }) => void;
  setThinking: (thinking: boolean) => void;
  setShowGameOver: (show: boolean) => void;
  setSelectedSquare: (square: string | null) => void;
  setBoardOrientation: (orientation: "white" | "black") => void;
  recordIllegalMove: () => void;
  resetGame: () => void;
}

const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const useGameStore = create<GameSlice>((set) => ({
  // Config
  mode: "solo",
  stockfishLevel: 3,
  playerColor: "w",

  // Board
  fen: INITIAL_FEN,
  turn: "w",
  isCheck: false,
  isGameOver: false,
  result: null,
  endReason: null,
  lastMove: null,

  // History
  moves: [],
  captured: { w: [], b: [] },
  illegalMoveAttempts: 0,

  // UI
  boardOrientation: "white",
  isThinking: false,
  showGameOver: false,
  selectedSquare: null,

  // Actions
  setMode: (mode) => set({ mode }),
  setStockfishLevel: (level) => set({ stockfishLevel: level }),
  setPlayerColor: (color) =>
    set({ playerColor: color, boardOrientation: color === "w" ? "white" : "black" }),
  updateFromEngine: (state) =>
    set((prev) => ({
      ...state,
      // Only flip showGameOver to true on the transition from playing → game over
      showGameOver: prev.showGameOver || (!prev.isGameOver && state.isGameOver),
    })),
  setThinking: (thinking) => set({ isThinking: thinking }),
  setShowGameOver: (show) => set({ showGameOver: show }),
  setSelectedSquare: (square) => set({ selectedSquare: square }),
  setBoardOrientation: (orientation) => set({ boardOrientation: orientation }),
  recordIllegalMove: () =>
    set((s) => ({ illegalMoveAttempts: s.illegalMoveAttempts + 1 })),
  resetGame: () =>
    set({
      fen: INITIAL_FEN,
      turn: "w",
      isCheck: false,
      isGameOver: false,
      result: null,
      endReason: null,
      lastMove: null,
      moves: [],
      captured: { w: [], b: [] },
      illegalMoveAttempts: 0,
      isThinking: false,
      showGameOver: false,
      selectedSquare: null,
    }),
}));
