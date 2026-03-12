"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { getSocket } from "@/lib/socket";
import type {
  GameState,
  MoveData,
  ClockState,
  PieceColor,
  GameResult,
  EndReason,
  MoveRecord,
} from "@blitzchill/shared";

interface OnlineGameState {
  /** Current game state from server */
  game: GameState | null;
  /** Our assigned color */
  playerColor: PieceColor | null;
  /** Connection status */
  isConnected: boolean;
  /** Waiting for opponent */
  isWaiting: boolean;
  /** Game is active */
  isActive: boolean;
  /** Game is over */
  isOver: boolean;
  /** Opponent disconnected */
  opponentDisconnected: boolean;
  /** Grace period remaining (ms) */
  gracePeriodMs: number;
  /** Draw offered to us */
  drawOffered: boolean;
  /** Error message */
  error: string | null;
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
 * Handles join, moves, clock sync, draw offers, disconnection.
 */
export function useOnlineGame(gameId: string | null): OnlineGameState & OnlineGameActions {
  const [game, setGame] = useState<GameState | null>(null);
  const [playerColor, setPlayerColor] = useState<PieceColor | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [gracePeriodMs, setGracePeriodMs] = useState(0);
  const [drawOffered, setDrawOffered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const joinedRef = useRef(false);

  useEffect(() => {
    if (!gameId) return;

    const socket = getSocket();

    // Connection handlers
    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    // Game event handlers
    const onState = (state: GameState) => {
      setGame(state);
      setError(null);
    };

    const onMoved = (data: { move: MoveRecord; fen: string; turn: PieceColor; clock: ClockState }) => {
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fen: data.fen,
          turn: data.turn,
          clock: data.clock,
          moves: [...prev.moves, data.move],
          moveCount: prev.moveCount + 1,
          drawOfferFrom: null, // Clear draw offer after move
        };
      });
      setDrawOffered(false);
    };

    const onGameOver = (data: { result: GameResult; reason: EndReason }) => {
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: "completed",
          result: data.result,
          endReason: data.reason,
        };
      });
    };

    const onClockSync = (clock: ClockState) => {
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, clock };
      });
    };

    const onDrawOfferedEvent = (data: { from: PieceColor }) => {
      // Only show the offer if it's from the opponent
      if (data.from !== playerColor) {
        setDrawOffered(true);
      }
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, drawOfferFrom: data.from };
      });
    };

    const onDrawDeclinedEvent = () => {
      setDrawOffered(false);
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, drawOfferFrom: null };
      });
    };

    const onOpponentDisconnected = (data: { gracePeriodMs: number }) => {
      setOpponentDisconnected(true);
      setGracePeriodMs(data.gracePeriodMs);
    };

    const onOpponentReconnected = () => {
      setOpponentDisconnected(false);
      setGracePeriodMs(0);
    };

    const onSpectators = (data: { count: number }) => {
      setGame((prev) => {
        if (!prev) return prev;
        return { ...prev, spectatorCount: data.count };
      });
    };

    const onError = (data: { code: string; message: string }) => {
      setError(data.message);
    };

    // Register listeners
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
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
    } else {
      setIsConnected(true);
    }

    // Join the game once connected
    const joinGame = () => {
      if (joinedRef.current) return;
      joinedRef.current = true;

      socket.emit("game:join", { gameId }, (state) => {
        if (state) {
          setGame(state);
          // Determine our color
          if (state.white?.id === socket.id) {
            setPlayerColor("w");
          } else if (state.black?.id === socket.id) {
            setPlayerColor("b");
          }
          // else: spectator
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
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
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
      socket.disconnect();
      joinedRef.current = false;
    };
  }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Actions ---

  const makeMove = useCallback(
    (move: MoveData): Promise<boolean> => {
      return new Promise((resolve) => {
        const socket = getSocket();
        if (!socket.connected) {
          resolve(false);
          return;
        }
        socket.emit("game:move", move, (result) => {
          resolve(result.valid);
        });
      });
    },
    []
  );

  const resign = useCallback(() => {
    getSocket().emit("game:resign");
  }, []);

  const offerDraw = useCallback(() => {
    getSocket().emit("game:draw:offer");
  }, []);

  const acceptDraw = useCallback(() => {
    getSocket().emit("game:draw:accept");
    setDrawOffered(false);
  }, []);

  const declineDraw = useCallback(() => {
    getSocket().emit("game:draw:decline");
    setDrawOffered(false);
  }, []);

  return {
    game,
    playerColor,
    isConnected,
    isWaiting: game?.status === "waiting",
    isActive: game?.status === "active",
    isOver: game?.status === "completed" || game?.status === "abandoned",
    opponentDisconnected,
    gracePeriodMs,
    drawOffered,
    error,
    makeMove,
    resign,
    offerDraw,
    acceptDraw,
    declineDraw,
  };
}
