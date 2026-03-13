"use client";

import { useSyncExternalStore, useMemo } from "react";
import { getSocket, connectWithAuth, isClientSide, getReconnectFailed, subscribeReconnectFailed, type TypedSocket } from "@/lib/socket";

function getConnectionSnapshot(): boolean {
  if (!isClientSide()) return false;
  try { return getSocket().connected; } catch { return false; }
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribeToConnection(callback: () => void): () => void {
  if (!isClientSide()) return () => {};

  const s = getSocket();
  s.on("connect", callback);
  s.on("disconnect", callback);

  if (!s.connected) {
    connectWithAuth();
  }

  return () => {
    s.off("connect", callback);
    s.off("disconnect", callback);
  };
}

/**
 * Manages the Socket.IO connection lifecycle.
 * Connects on mount. Does NOT disconnect on unmount (singleton pattern —
 * multiple consumers may share the same socket).
 * Socket.IO's built-in reconnection handles dropped connections.
 */
export function useSocket() {
  const isConnected = useSyncExternalStore(
    subscribeToConnection,
    getConnectionSnapshot,
    getServerSnapshot
  );

  const reconnectFailed = useSyncExternalStore(
    subscribeReconnectFailed,
    getReconnectFailed,
    getServerSnapshot
  );

  const socket = useMemo<TypedSocket | null>(() => {
    if (!isClientSide()) return null;
    return getSocket();
  }, []);

  return { socket, isConnected, reconnectFailed };
}
