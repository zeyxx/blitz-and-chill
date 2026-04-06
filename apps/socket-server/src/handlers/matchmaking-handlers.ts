import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";
import { GameManager } from "../game/GameManager.js";
import { MatchmakingQueue } from "../matchmaking/MatchmakingQueue.js";
import { RateLimiter } from "../middleware/rate-limiter.js";
import { anonPlayer, loadPlayerFromDb } from "../utils/player.js";
import { isValidTimeControl } from "../utils/validation.js";
import { log } from "../utils/logger.js";

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

/**
 * Register matchmaking event handlers on a socket.
 */
export function registerMatchmakingHandlers(
  _io: TypedServer,
  socket: TypedSocket,
  manager: GameManager,
  queue: MatchmakingQueue,
  rateLimiter: RateLimiter
): void {
  // --- Join matchmaking queue ---
  socket.on("matchmaking:join", async (data) => {
    try {
      if (!rateLimiter.check(socket.id, "matchmaking:join")) {
        socket.emit("matchmaking:cancelled", { reason: "rate_limited" });
        return;
      }

      if (!data || !isValidTimeControl(data.timeControl)) {
        socket.emit("matchmaking:cancelled", { reason: "invalid_data" });
        return;
      }

      // Cannot join queue while in an active game
      const existingGame = manager.getGameForSocket(socket.id);
      if (existingGame) {
        if (existingGame.status === "active" || existingGame.status === "waiting") {
          socket.emit("matchmaking:cancelled", { reason: "already_in_game" });
          return;
        }
        // Game ended but socket association wasn't cleaned up yet — dissociate proactively
        manager.dissociateSocket(socket.id);
      }

      const player = socket.data.userId
        ? await loadPlayerFromDb(socket.data.userId, socket.data.username)
        : anonPlayer(socket.id);
      const position = queue.join(
        socket.id,
        player,
        data.timeControl,
        data.stake ?? 0
      );

      // position = 0 means immediately matched (onMatchFound fires separately)
      if (position > 0) {
        socket.emit("matchmaking:queued", { position });
      }
    } catch (err) {
      log.error("matchmaking:join", "error", err);
      socket.emit("matchmaking:cancelled", { reason: "server_error" });
    }
  });

  // --- Leave matchmaking queue ---
  socket.on("matchmaking:leave", () => {
    try {
      if (!rateLimiter.check(socket.id, "matchmaking:leave")) return;

      const wasQueued = queue.leave(socket.id);
      if (wasQueued) {
        socket.emit("matchmaking:cancelled", { reason: "user_cancelled" });
      }
    } catch (err) {
      log.error("matchmaking:leave", "error", err);
    }
  });

  // --- Cleanup on disconnect ---
  socket.on("disconnect", () => {
    queue.leave(socket.id);
  });
}
