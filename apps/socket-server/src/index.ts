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
import { authMiddleware } from "./middleware/auth-middleware.js";
import { anonPlayer } from "./utils/player.js";
import { wireRoomEvents } from "./utils/room-events.js";
import { log } from "./utils/logger.js";
import { MAX_CONNECTIONS_PER_IP } from "./constants.js";

const PORT = parseInt(process.env.PORT || "3001", 10);
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const httpServer = createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", uptime: process.uptime() }));
    return;
  }
  res.writeHead(404);
  res.end();
});
const manager = new GameManager();
const rateLimiter = new RateLimiter();
const matchmakingQueue = new MatchmakingQueue();

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        log.warn("cors", `rejected origin: ${origin}`);
        callback(new Error("CORS origin not allowed"));
      }
    },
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

    log.info("matchmaking", `${whiteEntry.player.username} (W) vs ${blackEntry.player.username} (B) → ${room.id}`);
  } catch (err) {
    log.error("matchmaking", "onMatchFound error", err);
  }
};

// --- Auth middleware: attach userId/username to socket.data ---
io.use(authMiddleware);

// --- Per-IP connection limiting ---
const connectionsByIp = new Map<string, number>();

io.on("connection", (socket) => {
  const ip = socket.handshake.headers["x-forwarded-for"] as string | undefined
    ?? socket.handshake.address;

  const count = connectionsByIp.get(ip) ?? 0;
  if (count >= MAX_CONNECTIONS_PER_IP) {
    log.warn("connect", `rejected ${socket.id} from ${ip} (${count} connections)`);
    socket.disconnect(true);
    return;
  }
  connectionsByIp.set(ip, count + 1);

  socket.on("disconnect", () => {
    const cur = connectionsByIp.get(ip) ?? 1;
    if (cur <= 1) connectionsByIp.delete(ip);
    else connectionsByIp.set(ip, cur - 1);
  });

  log.debug("connect", socket.id);
  registerGameHandlers(io, socket, manager, rateLimiter);
  registerMatchmakingHandlers(io, socket, manager, matchmakingQueue, rateLimiter);
});

httpServer.listen(PORT, () => {
  log.info("server", `Blitz & Chill socket server running on :${PORT}`);
});

// Graceful shutdown
function shutdown() {
  log.info("server", "Shutting down...");
  matchmakingQueue.destroy();
  manager.destroy();
  rateLimiter.destroy();
  io.close();
  httpServer.close();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
