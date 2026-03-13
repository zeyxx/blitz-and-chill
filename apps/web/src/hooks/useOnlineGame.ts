"use client";

import { useCallback } from "react";
import { useSocket } from "./useSocket";
import { useGameState } from "./useGameState";
import { useGameActions } from "./useGameActions";
import type { TypedSocket } from "@/lib/socket";
import type {
  GameState,
  MoveData,
  PieceColor,
} from "@blitzchill/shared";

interface OnlineGameState {
  game: GameState | null;
  playerColor: PieceColor | null;
  isConnected: boolean;
  isWaiting: boolean;
  isActive: boolean;
  isOver: boolean;
  opponentDisconnected: boolean;
  gracePeriodMs: number;
  drawOffered: boolean;
  drawOfferSent: boolean;
  isCheck: boolean;
  error: string | null;
  ratingChange: number | null;
  socket: TypedSocket | null;
  reconnectFailed: boolean;
}

interface OnlineGameActions {
  makeMove: (move: MoveData) => Promise<boolean>;
  resign: () => void;
  offerDraw: () => void;
  acceptDraw: () => void;
  declineDraw: () => void;
}

/**
 * Manages the online game lifecycle for a given gameId.
 * Composes useSocket + useGameState + useGameActions.
 */
export function useOnlineGame(gameId: string | null): OnlineGameState & OnlineGameActions {
  const { socket, isConnected, reconnectFailed } = useSocket();

  const {
    game,
    playerColor,
    isCheck,
    isWaiting,
    isActive,
    isOver,
    drawOffered,
    drawOfferSent,
    opponentDisconnected,
    gracePeriodMs,
    error,
    ratingChange,
    setDrawOffered,
    setDrawOfferSent,
  } = useGameState(gameId);

  const onDrawOfferSent = useCallback(() => setDrawOfferSent(true), [setDrawOfferSent]);
  const onDrawCleared = useCallback(() => setDrawOffered(false), [setDrawOffered]);

  const actions = useGameActions(onDrawOfferSent, onDrawCleared);

  return {
    game,
    playerColor,
    isConnected,
    isWaiting,
    isActive,
    isOver,
    opponentDisconnected,
    gracePeriodMs,
    drawOffered,
    drawOfferSent,
    isCheck,
    error,
    ratingChange,
    socket,
    reconnectFailed,
    ...actions,
  };
}
