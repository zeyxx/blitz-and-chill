"use client";

import { useEffect, useRef, useState } from "react";
import { getSocket, isClientSide } from "@/lib/socket";
import { createChessInstance } from "@blitzchill/shared";
import type {
  GameState,
  MoveRecord,
  ClockState,
  PieceColor,
  GameResult,
  EndReason,
} from "@blitzchill/shared";

function deriveIsCheck(fen: string): boolean {
  try {
    return createChessInstance(fen).isCheck();
  } catch {
    return false;
  }
}

export interface GameStateResult {
  game: GameState | null;
  playerColor: PieceColor | null;
  isCheck: boolean;
  isWaiting: boolean;
  isActive: boolean;
  isOver: boolean;
  drawOffered: boolean;
  drawOfferSent: boolean;
  opponentDisconnected: boolean;
  gracePeriodMs: number;
  error: string | null;
  ratingChange: number | null;
  setDrawOffered: (v: boolean) => void;
  setDrawOfferSent: (v: boolean) => void;
}

/**
 * Manages game join, event listening, and all game state.
 * Combines connection-join logic with event subscriptions to avoid
 * cross-hook state synchronization issues.
 */
export function useGameState(gameId: string | null): GameStateResult {
  const [game, setGame] = useState<GameState | null>(null);
  const [playerColor, setPlayerColor] = useState<PieceColor | null>(null);
  const [isCheck, setIsCheck] = useState(false);
  const [drawOffered, setDrawOffered] = useState(false);
  const [drawOfferSent, setDrawOfferSent] = useState(false);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [gracePeriodMs, setGracePeriodMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [ratingChange, setRatingChange] = useState<number | null>(null);

  const activeRef = useRef(true);
  const joinedRef = useRef(false);
  const gameIdRef = useRef(gameId);
  const playerColorRef = useRef<PieceColor | null>(null);

  useEffect(() => {
    gameIdRef.current = gameId;
  }, [gameId]);

  useEffect(() => {
    if (!gameId || !isClientSide()) return;

    activeRef.current = true;
    joinedRef.current = false;

    // Matchmaking pre-sets the color to avoid socket.id vs userId mismatch
    // for authenticated users (where state.white.id is userId, not socketId).
    const storedColor = sessionStorage.getItem(`chessmate:color:${gameId}`) as PieceColor | null;
    if (storedColor) {
      setPlayerColor(storedColor);
      playerColorRef.current = storedColor;
      sessionStorage.removeItem(`chessmate:color:${gameId}`);
    }

    const socket = getSocket();

    // --- Connection handlers ---
    const onConnect = () => {
      if (!activeRef.current) return;

      // Auto-rejoin on reconnect
      if (joinedRef.current && gameIdRef.current) {
        socket.emit("game:join", { gameId: gameIdRef.current }, (state) => {
          if (!activeRef.current) return;
          if (state) {
            setGame(state);
            setIsCheck(deriveIsCheck(state.fen));
            setError(null);
          }
        });
      }
    };

    // --- Game event handlers ---
    const onState = (state: GameState) => {
      if (!activeRef.current) return;
      setGame(state);
      setIsCheck(deriveIsCheck(state.fen));
      setError(null);
    };

    const onMoved = (data: { move: MoveRecord; fen: string; turn: PieceColor; clock: ClockState }) => {
      if (!activeRef.current) return;
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fen: data.fen,
          turn: data.turn,
          clock: data.clock,
          moves: [...prev.moves, data.move],
          moveCount: prev.moveCount + 1,
          drawOfferFrom: null,
        };
      });
      setIsCheck(deriveIsCheck(data.fen));
      setDrawOffered(false);
      setDrawOfferSent(false);
    };

    const onGameOver = (data: {
      result: GameResult;
      reason: EndReason;
      whiteRatingChange?: number;
      blackRatingChange?: number;
    }) => {
      if (!activeRef.current) return;
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: "completed",
          result: data.result,
          endReason: data.reason,
        };
      });
      setRatingChange(
        playerColorRef.current === "w"
          ? data.whiteRatingChange ?? null
          : playerColorRef.current === "b"
            ? data.blackRatingChange ?? null
            : null
      );
      setDrawOffered(false);
      setDrawOfferSent(false);
    };

    const onClockSync = (clock: ClockState) => {
      if (!activeRef.current) return;
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, clock };
      });
    };

    const onDrawOfferedEvent = (data: { from: PieceColor }) => {
      if (!activeRef.current) return;
      const myColor = playerColorRef.current;
      if (data.from !== myColor) {
        setDrawOffered(true);
      } else {
        setDrawOfferSent(true);
      }
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, drawOfferFrom: data.from };
      });
    };

    const onDrawDeclinedEvent = () => {
      if (!activeRef.current) return;
      setDrawOffered(false);
      setDrawOfferSent(false);
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, drawOfferFrom: null };
      });
    };

    const onOpponentDisconnected = (data: { gracePeriodMs: number }) => {
      if (!activeRef.current) return;
      setOpponentDisconnected(true);
      setGracePeriodMs(data.gracePeriodMs);
    };

    const onOpponentReconnected = () => {
      if (!activeRef.current) return;
      setOpponentDisconnected(false);
      setGracePeriodMs(0);
    };

    const onSpectators = (data: { count: number }) => {
      if (!activeRef.current) return;
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, spectatorCount: data.count };
      });
    };

    const onError = (data: { code: string; message: string }) => {
      if (!activeRef.current) return;
      setError(data.message);
    };

    // Register all listeners
    socket.on("connect", onConnect);
    socket.on("game:state", onState);
    socket.on("game:moved", onMoved);
    socket.on("game:over", onGameOver);
    socket.on("game:clock", onClockSync);
    socket.on("game:draw:offered", onDrawOfferedEvent);
    socket.on("game:draw:declined", onDrawDeclinedEvent);
    socket.on("game:opponent:disconnected", onOpponentDisconnected);
    socket.on("game:opponent:reconnected", onOpponentReconnected);
    socket.on("game:spectators", onSpectators);
    socket.on("game:error", onError);

    // Connect if needed
    if (!socket.connected) {
      socket.connect();
    }

    // Join the game (with timeout to avoid infinite spinner if server is unresponsive)
    const JOIN_TIMEOUT_MS = 8000;

    const joinGame = () => {
      if (joinedRef.current || !activeRef.current) return;
      if (gameIdRef.current !== gameId) return;
      joinedRef.current = true;

      let responded = false;
      const timeout = setTimeout(() => {
        if (!responded && activeRef.current) {
          setError("Server did not respond — try refreshing the page");
        }
      }, JOIN_TIMEOUT_MS);

      socket.emit("game:join", { gameId }, (state) => {
        responded = true;
        clearTimeout(timeout);
        if (!activeRef.current) return;
        if (state) {
          setGame(state);
          setIsCheck(deriveIsCheck(state.fen));
          // Only derive color if not already set (e.g., from matchmaking:found)
          if (!playerColorRef.current) {
            if (state.white?.id === socket.id) {
              setPlayerColor("w");
              playerColorRef.current = "w";
            } else if (state.black?.id === socket.id) {
              setPlayerColor("b");
              playerColorRef.current = "b";
            }
          }
        } else {
          setError("Game not found");
        }
      });
    };

    if (socket.connected) {
      joinGame();
    } else {
      socket.once("connect", joinGame);
    }

    return () => {
      activeRef.current = false;
      joinedRef.current = false;
      socket.off("connect", joinGame);
      socket.off("connect", onConnect);
      socket.off("game:state", onState);
      socket.off("game:moved", onMoved);
      socket.off("game:over", onGameOver);
      socket.off("game:clock", onClockSync);
      socket.off("game:draw:offered", onDrawOfferedEvent);
      socket.off("game:draw:declined", onDrawDeclinedEvent);
      socket.off("game:opponent:disconnected", onOpponentDisconnected);
      socket.off("game:opponent:reconnected", onOpponentReconnected);
      socket.off("game:spectators", onSpectators);
      socket.off("game:error", onError);
    };
  }, [gameId]);

  return {
    game,
    playerColor,
    isCheck,
    isWaiting: game?.status === "waiting",
    isActive: game?.status === "active",
    isOver: game?.status === "completed" || game?.status === "abandoned",
    drawOffered,
    drawOfferSent,
    opponentDisconnected,
    gracePeriodMs,
    error,
    ratingChange,
    setDrawOffered,
    setDrawOfferSent,
  };
}
