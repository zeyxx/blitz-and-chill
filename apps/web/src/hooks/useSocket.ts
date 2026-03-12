"use client";

import { useEffect, useState } from "react";
import { getSocket, isClientSide, type TypedSocket } from "@/lib/socket";

/**
 * Manages the Socket.IO connection lifecycle.
 * Connects on mount. Does NOT disconnect on unmount (singleton pattern —
 * multiple consumers may share the same socket).
 * Socket.IO's built-in reconnection handles dropped connections.
 */
export function useSocket() {
  const [socket, setSocket] = useState<TypedSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!isClientSide()) return;

    const s = getSocket();
    setSocket(s);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);

    if (!s.connected) {
      s.connect();
    } else {
      setIsConnected(true);
    }

    return () => {
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
      // Do NOT call socket.disconnect() — other consumers may still need it
    };
  }, []);

  return { socket, isConnected };
}
