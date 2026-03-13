import { createServer } from "node:http";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";
import { GameManager } from "./game/GameManager.js";
import { registerGameHandlers } from "./handlers/game-handlers.js";
import { RateLimiter } from "./middleware/rate-limiter.js";

const PORT = parseInt(process.env.PORT || "3001", 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const httpServer = createServer();
const manager = new GameManager();
const rateLimiter = new RateLimiter();

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);
  registerGameHandlers(io, socket, manager, rateLimiter);
});

httpServer.listen(PORT, () => {
  console.log(`⚡ Blitz & Chill socket server running on :${PORT}`);
});

// Graceful shutdown
function shutdown() {
  console.log("Shutting down...");
  manager.destroy();
  rateLimiter.destroy();
  io.close();
  httpServer.close();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
