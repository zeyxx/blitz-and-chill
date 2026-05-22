"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { TimeControl, PlayerInfo, PieceColor } from "@blitzchill/shared";
import { getSocket, isClientSide } from "@/lib/socket";

export interface MatchFoundData {
  gameId: string;
  opponent: PlayerInfo;
  yourColor: PieceColor;
  timeControl: TimeControl;
}

const AI_FALLBACK_TIMEOUT_MS = 30_000;

interface UseMatchmakingReturn {
  isSearching: boolean;
  queuePosition: number | null;
  searchTimeMs: number;
  error: string | null;
  showFallback: boolean;
  joinQueue: (timeControl: TimeControl, stake?: number) => void;
  leaveQueue: () => void;
}

export function useMatchmaking(
  onMatchFound?: (data: MatchFoundData) => void
): UseMatchmakingReturn {
  const [isSearching, setIsSearching] = useState(false);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [searchTimeMs, setSearchTimeMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showFallback, setShowFallback] = useState(false);

  const searchingRef = useRef(false);
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const onMatchFoundRef = useRef(onMatchFound);
  onMatchFoundRef.current = onMatchFound;
  const doJoinRef = useRef<(() => void) | null>(null);

  // Cleanup search timer
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (fallbackRef.current) {
      clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
    setShowFallback(false);
  }, []);

  const joinQueue = useCallback(
    (timeControl: TimeControl, stake: number = 0) => {
      if (!isClientSide()) return;
      setError(null);

      const socket = getSocket();
      if (!socket.connected) {
        socket.connect();
      }

      const QUEUE_ACK_TIMEOUT_MS = 8000;

      const doJoin = () => {
        let acked = false;
        const ackTimeout = setTimeout(() => {
          if (!acked && searchingRef.current) {
            setError("Server did not respond — try again");
            setIsSearching(false);
            searchingRef.current = false;
            stopTimer();
          }
        }, QUEUE_ACK_TIMEOUT_MS);

        socket.emit("matchmaking:join", { timeControl, stake });
        setIsSearching(true);
        searchingRef.current = true;
        startTimeRef.current = Date.now();
        setSearchTimeMs(0);

        // Cancel timeout once server confirms we're queued
        const origHandler = (data: { position: number }) => {
          acked = true;
          clearTimeout(ackTimeout);
        };
        socket.once("matchmaking:queued", origHandler);

        // Update elapsed time every second
        timerRef.current = setInterval(() => {
          setSearchTimeMs(Date.now() - startTimeRef.current);
        }, 1000);

        // AI fallback after timeout
        fallbackRef.current = setTimeout(() => {
          if (searchingRef.current) {
            setShowFallback(true);
          }
        }, AI_FALLBACK_TIMEOUT_MS);
      };

      doJoinRef.current = doJoin;

      if (socket.connected) {
        doJoin();
      } else {
        socket.once("connect", doJoin);
      }
    },
    [stopTimer]
  );

  const leaveQueue = useCallback(() => {
    if (!isClientSide()) return;

    const socket = getSocket();
    socket.emit("matchmaking:leave");

    setIsSearching(false);
    searchingRef.current = false;
    setQueuePosition(null);
    setSearchTimeMs(0);
    stopTimer();
  }, [stopTimer]);

  // Socket event listeners
  useEffect(() => {
    if (!isClientSide()) return;

    const socket = getSocket();

    const handleQueued = (data: { position: number }) => {
      setQueuePosition(data.position);
    };

    const handleFound = (data: MatchFoundData) => {
      setIsSearching(false);
      searchingRef.current = false;
      setQueuePosition(null);
      setSearchTimeMs(0);
      stopTimer();
      onMatchFoundRef.current?.(data);
    };

    const handleCancelled = (data: { reason: string }) => {
      setIsSearching(false);
      searchingRef.current = false;
      setQueuePosition(null);
      setSearchTimeMs(0);
      stopTimer();

      if (data.reason !== "user_cancelled") {
        setError(data.reason);
      }
    };

    socket.on("matchmaking:queued", handleQueued);
    socket.on("matchmaking:found", handleFound);
    socket.on("matchmaking:cancelled", handleCancelled);

    return () => {
      if (doJoinRef.current) {
        socket.off("connect", doJoinRef.current);
      }
      socket.off("matchmaking:queued", handleQueued);
      socket.off("matchmaking:found", handleFound);
      socket.off("matchmaking:cancelled", handleCancelled);

      // Leave queue on unmount if still searching
      if (searchingRef.current) {
        socket.emit("matchmaking:leave");
      }
      stopTimer();
    };
  }, [stopTimer]);

  return {
    isSearching,
    queuePosition,
    searchTimeMs,
    error,
    showFallback,
    joinQueue,
    leaveQueue,
  };
}
