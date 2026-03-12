"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { getSocket, isClientSide } from "@/lib/socket";
import { createChessInstance } from "@blitzchill/shared";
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
  /** Draw offered to us by opponent */
  drawOffered: boolean;
  /** We have a pending draw offer out */
  drawOfferSent: boolean;
  /** Is the current position a check? */
  isCheck: boolean;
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

/** Derive isCheck from a FEN string using chess.js. */
function deriveIsCheck(fen: string): boolean {
  try {
    const chess = createChessInstance(fen);
    return chess.isCheck();
  } catch {
    return false;
  }
}

/**
 * Manages the online game lifecycle for a given gameId.
 * Handles join, moves, clock sync, draw offers, disconnection, and reconnection.
 */
export function useOnlineGame(gameId: string | null): OnlineGameState & OnlineGameActions {
  const [game, setGame] = useState<GameState | null>(null);
  const [playerColor, setPlayerColor] = useState<PieceColor | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [gracePeriodMs, setGracePeriodMs] = useState(0);
  const [drawOffered, setDrawOffered] = useState(false);
  const [drawOfferSent, setDrawOfferSent] = useState(false);
  const [isCheck, setIsCheck] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track if this effect instance is still active (prevents stale updates)
  const activeRef = useRef(true);
  const joinedRef = useRef(false);
  const gameIdRef = useRef(gameId);

  // Store playerColor in a ref so event handlers can read the latest value
  const playerColorRef = useRef<PieceColor | null>(null);

  // Keep refs in sync (must be in effect, not during render)
  useEffect(() => {
    gameIdRef.current = gameId;
  }, [gameId]);

  useEffect(() => {
    if (!gameId || !isClientSide()) return;

    activeRef.current = true;
    joinedRef.current = false;

    const socket = getSocket();

    // Connection handlers
    const onConnect = () => {
      if (!activeRef.current) return;
      setIsConnected(true);

      // Auto-rejoin on reconnect (H2 fix)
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

    const onDisconnect = () => {
      if (!activeRef.current) return;
      setIsConnected(false);
    };

    // Game event handlers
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

    const onGameOver = (data: { result: GameResult; reason: EndReason }) => {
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
      // H6 fix: separate "opponent offered" vs "we offered"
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
      if (joinedRef.current || !activeRef.current) return;
      // H5 fix: guard with activeRef to prevent stale join
      if (gameIdRef.current !== gameId) return;
      joinedRef.current = true;

      socket.emit("game:join", { gameId }, (state) => {
        if (!activeRef.current) return;
        if (state) {
          setGame(state);
          setIsCheck(deriveIsCheck(state.fen));
          // Determine our color
          if (state.white?.id === socket.id) {
            setPlayerColor("w");
            playerColorRef.current = "w";
          } else if (state.black?.id === socket.id) {
            setPlayerColor("b");
            playerColorRef.current = "b";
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
      activeRef.current = false;
      joinedRef.current = false;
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
      // Do NOT disconnect — socket is shared singleton
    };
  }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Actions ---

  const makeMove = useCallback(
    (move: MoveData): Promise<boolean> => {
      return new Promise((resolve) => {
        if (!isClientSide()) { resolve(false); return; }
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
    if (!isClientSide()) return;
    getSocket().emit("game:resign");
  }, []);

  const offerDraw = useCallback(() => {
    if (!isClientSide()) return;
    getSocket().emit("game:draw:offer");
    setDrawOfferSent(true);
  }, []);

  const acceptDraw = useCallback(() => {
    if (!isClientSide()) return;
    getSocket().emit("game:draw:accept");
    setDrawOffered(false);
  }, []);

  const declineDraw = useCallback(() => {
    if (!isClientSide()) return;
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
    drawOfferSent,
    isCheck,
    error,
    makeMove,
    resign,
    offerDraw,
    acceptDraw,
    declineDraw,
  };
}
