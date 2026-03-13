import { io, Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";

export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001";

let socket: TypedSocket | null = null;

/** Fetch the current session token for socket auth. Returns null if not logged in. */
async function getAuthToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/get-session", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.session?.token ?? null;
  } catch {
    return null;
  }
}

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

/** Connect the socket with auth token if available. */
export async function connectWithAuth(): Promise<TypedSocket> {
  const s = getSocket();
  const token = await getAuthToken();
  if (token) {
    s.auth = { token };
  }
  if (!s.connected) {
    s.connect();
  }
  return s;
}

/** True when the socket has exhausted all reconnection attempts. */
let reconnectFailed = false;
let reconnectFailedListeners = new Set<() => void>();
let reconnectListenerAttached = false;

export function getReconnectFailed(): boolean {
  return reconnectFailed;
}

export function subscribeReconnectFailed(cb: () => void): () => void {
  reconnectFailedListeners.add(cb);

  // Lazily attach the one-time listener
  if (!reconnectListenerAttached) {
    reconnectListenerAttached = true;
    const s = getSocket();
    s.io.on("reconnect_failed", () => {
      reconnectFailed = true;
      for (const listener of reconnectFailedListeners) listener();
    });
    s.on("connect", () => {
      reconnectFailed = false;
      for (const listener of reconnectFailedListeners) listener();
    });
  }

  return () => { reconnectFailedListeners.delete(cb); };
}

/** Check if we're in a browser environment. */
export function isClientSide(): boolean {
  return typeof window !== "undefined";
}
