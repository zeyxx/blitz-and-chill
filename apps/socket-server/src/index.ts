import { createServer } from "node:http";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";

const PORT = parseInt(process.env.PORT || "3001", 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const httpServer = createServer();

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log(`[connect] ${socket.id}`);

  socket.on("disconnect", (reason) => {
    console.log(`[disconnect] ${socket.id}: ${reason}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`⚡ Blitz & Chill socket server running on :${PORT}`);
});
