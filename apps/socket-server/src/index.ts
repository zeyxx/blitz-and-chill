import { createServer } from "node:http";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";
import { GameManager } from "./game/GameManager.js";
import { registerGameHandlers } from "./handlers/game-handlers.js";
import { registerMatchmakingHandlers } from "./handlers/matchmaking-handlers.js";
import { MatchmakingQueue } from "./matchmaking/MatchmakingQueue.js";
import { RateLimiter } from "./middleware/rate-limiter.js";
import { anonPlayer } from "./utils/player.js";
import { wireRoomEvents } from "./utils/room-events.js";

const PORT = parseInt(process.env.PORT || "3001", 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const httpServer = createServer();
const manager = new GameManager();
const rateLimiter = new RateLimiter();
const matchmakingQueue = new MatchmakingQueue();

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    credentials: true,
  },
});

// --- Matchmaking: when two players are paired ---
matchmakingQueue.onMatchFound = ({ entry1, entry2 }) => {
  try {
    const room = manager.createGame({
      mode: "online",
      timeControl: entry1.timeControl,
      stake: entry1.stake,
    });
    wireRoomEvents(io, room);

    // Random color assignment (fair)
    const whiteEntry = Math.random() < 0.5 ? entry1 : entry2;
    const blackEntry = whiteEntry === entry1 ? entry2 : entry1;

    room.addPlayer(whiteEntry.socketId, whiteEntry.player);
    room.addPlayer(blackEntry.socketId, blackEntry.player);

    // Join both sockets to the Socket.IO room
    io.in(whiteEntry.socketId).socketsJoin(room.id);
    io.in(blackEntry.socketId).socketsJoin(room.id);

    manager.associateSocket(whiteEntry.socketId, room.id);
    manager.associateSocket(blackEntry.socketId, room.id);

    // Notify each player
    const whiteSocket = io.sockets.sockets.get(whiteEntry.socketId);
    const blackSocket = io.sockets.sockets.get(blackEntry.socketId);

    whiteSocket?.emit("matchmaking:found", {
      gameId: room.id,
      opponent: blackEntry.player,
      yourColor: "w",
      timeControl: entry1.timeControl,
    });

    blackSocket?.emit("matchmaking:found", {
      gameId: room.id,
      opponent: whiteEntry.player,
      yourColor: "b",
      timeControl: entry1.timeControl,
    });

    // Broadcast full game state to the room
    io.to(room.id).emit("game:state", room.getState());

    console.log(
      `[matchmaking] ${whiteEntry.player.username} (W) vs ${blackEntry.player.username} (B) → ${room.id}`
    );
  } catch (err) {
    console.error("[matchmaking:onMatchFound] error:", err);
  }
};

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);
  registerGameHandlers(io, socket, manager, rateLimiter);
  registerMatchmakingHandlers(io, socket, manager, matchmakingQueue, rateLimiter);
});

httpServer.listen(PORT, () => {
  console.log(`⚡ Blitz & Chill socket server running on :${PORT}`);
});

// Graceful shutdown
function shutdown() {
  console.log("Shutting down...");
  matchmakingQueue.destroy();
  manager.destroy();
  rateLimiter.destroy();
  io.close();
  httpServer.close();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
