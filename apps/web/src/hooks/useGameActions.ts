"use client";

import { useCallback } from "react";
import { getSocket, isClientSide } from "@/lib/socket";
import type { MoveData } from "@blitzchill/shared";

export interface GameActions {
  makeMove: (move: MoveData) => Promise<boolean>;
  resign: () => void;
  offerDraw: () => void;
  acceptDraw: () => void;
  declineDraw: () => void;
}

/**
 * Provides game action methods (move, resign, draw).
 * These are stateless — they just emit socket events.
 */
export function useGameActions(
  onDrawOfferSent?: () => void,
  onDrawCleared?: () => void
): GameActions {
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
    onDrawOfferSent?.();
  }, [onDrawOfferSent]);

  const acceptDraw = useCallback(() => {
    if (!isClientSide()) return;
    getSocket().emit("game:draw:accept");
    onDrawCleared?.();
  }, [onDrawCleared]);

  const declineDraw = useCallback(() => {
    if (!isClientSide()) return;
    getSocket().emit("game:draw:decline");
    onDrawCleared?.();
  }, [onDrawCleared]);

  return { makeMove, resign, offerDraw, acceptDraw, declineDraw };
}
