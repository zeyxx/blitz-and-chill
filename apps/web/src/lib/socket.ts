import { io, Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";

export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001";

let socket: TypedSocket | null = null;

/** Get or create the singleton socket connection. SSR-safe. */
export function getSocket(): TypedSocket {
  if (typeof window === "undefined") {
    throw new Error("getSocket() must only be called in the browser");
  }
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
  }
  return socket;
}

/** Check if we're in a browser environment. */
export function isClientSide(): boolean {
  return typeof window !== "undefined";
}
