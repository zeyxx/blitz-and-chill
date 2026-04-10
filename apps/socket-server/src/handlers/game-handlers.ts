import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@blitzchill/shared";
import { GameManager } from "../game/GameManager.js";
import { RateLimiter } from "../middleware/rate-limiter.js";
import { anonPlayer, loadPlayerFromDb } from "../utils/player.js";
import { wireRoomEvents } from "../utils/room-events.js";
import { randomBytes } from "node:crypto";
import { isValidTimeControl, isValidMoveData, isValidGameId, isValidChatMessage, sanitizeChatMessage } from "../utils/validation.js";
import { log } from "../utils/logger.js";

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

/** Emit a typed error to a socket. */
function emitError(socket: TypedSocket, code: string, message: string): void {
  socket.emit("game:error", { code, message });
}

/**
 * Register all game-related event handlers on a socket.
 */
export function registerGameHandlers(
  io: TypedServer,
  socket: TypedSocket,
  manager: GameManager,
  rateLimiter: RateLimiter
): void {
  function hasBlockingGameAssociation(targetGameId?: string): boolean {
    const existingGame = manager.getGameForSocket(socket.id);
    if (!existingGame) return false;

    const sameGame = targetGameId !== undefined && existingGame.id === targetGameId;
    if (sameGame) return false;

    if (existingGame.status === "active" || existingGame.status === "waiting") {
      return true;
    }

    manager.dissociateSocket(socket.id);
    return false;
  }

  /** Check rate limit; emit error and return true if blocked. */
  function rateLimited(event: string): boolean {
    if (!rateLimiter.check(socket.id, event)) {
      emitError(socket, "rate_limited", "Too many requests, slow down");
      return true;
    }
    return false;
  }

  // --- Create a new game (challenge link flow) ---
  socket.on("game:create", async (data, ack) => {
    try {
      if (rateLimited("game:create")) { ack({ gameId: "" }); return; }
      if (!data || !isValidTimeControl(data.timeControl)) {
        emitError(socket, "invalid_data", "Invalid time control");
        ack({ gameId: "" });
        return;
      }
      if (hasBlockingGameAssociation()) {
        emitError(socket, "already_in_game", "Leave your current game before creating another");
        ack({ gameId: "" });
        return;
      }

      const room = manager.createGame({
        mode: "online",
        timeControl: data.timeControl,
        stake: 0,
      });
      wireRoomEvents(io, room);

      // Creator joins as white
      const player = socket.data.userId
        ? await loadPlayerFromDb(socket.data.userId, socket.data.username)
        : anonPlayer(socket.id);
      room.addPlayer(socket.id, player);

      socket.join(room.id);
      manager.associateSocket(socket.id, room.id);

      ack({ gameId: room.id });
    } catch (err) {
      log.error("game:create", "error", err);
      emitError(socket, "server_error", "Failed to create game");
      ack({ gameId: "" });
    }
  });

  // --- Join an existing game ---
  socket.on("game:join", async (data, ack) => {
    try {
      if (rateLimited("game:join")) { ack(null); return; }
      if (!data || !isValidGameId(data.gameId)) {
        ack(null);
        return;
      }
      if (hasBlockingGameAssociation(data.gameId)) {
        emitError(socket, "already_in_game", "Leave your current game before joining another");
        ack(null);
        return;
      }

      const room = manager.getGame(data.gameId);
      if (!room) {
        ack(null);
        return;
      }

      const player = socket.data.userId
        ? await loadPlayerFromDb(socket.data.userId, socket.data.username)
        : anonPlayer(socket.id);

      // --- Reconnect detection ---
      // If this is an authenticated user who was already a player in this room,
      // treat this as a reconnect (new socket ID, same user).
      if (socket.data.userId) {
        const existing = room.findPlayerByUserId(socket.data.userId);
        if (existing && existing.oldSocketId !== socket.id) {
          manager.dissociateSocket(existing.oldSocketId);
          room.handleReconnect(existing.oldSocketId, socket.id);
          socket.join(room.id);
          manager.associateSocket(socket.id, room.id);
          ack(room.getState());
          return;
        }
      }

      // --- Normal join flow ---
      const color = room.addPlayer(socket.id, player);

      socket.join(room.id);
      manager.associateSocket(socket.id, room.id);

      if (color) {
        // Joined as player
        ack(room.getState());

        // If game just started (both players present), broadcast full state
        if (room.status === "active") {
          io.to(room.id).emit("game:state", room.getState());
        }
      } else {
        // Room is full — join as spectator
        room.addSpectator(socket.id);
        ack(room.getState());
      }
    } catch (err) {
      log.error("game:join", "error", err);
      ack(null);
    }
  });

  // --- Submit a move ---
  socket.on("game:move", (moveData, ack) => {
    try {
      if (rateLimited("game:move")) { ack({ valid: false, error: "invalid_data" }); return; }
      if (!isValidMoveData(moveData)) {
        ack({ valid: false, error: "invalid_data" });
        return;
      }

      const room = manager.getGameForSocket(socket.id);
      if (!room) {
        ack({ valid: false, error: "invalid_data" });
        return;
      }

      ack(room.makeMove(socket.id, moveData));
    } catch (err) {
      log.error("game:move", "error", err);
      ack({ valid: false, error: "invalid_data" });
    }
  });

  // --- Resign ---
  socket.on("game:resign", () => {
    try {
      if (rateLimited("game:resign")) return;
      manager.getGameForSocket(socket.id)?.resign(socket.id);
    } catch (err) {
      log.error("game:resign", "error", err);
    }
  });

  // --- Draw flow ---
  socket.on("game:draw:offer", () => {
    try {
      if (rateLimited("game:draw:offer")) return;
      manager.getGameForSocket(socket.id)?.offerDraw(socket.id);
    } catch (err) {
      log.error("game:draw:offer", "error", err);
    }
  });

  socket.on("game:draw:accept", () => {
    try {
      if (rateLimited("game:draw:accept")) return;
      manager.getGameForSocket(socket.id)?.acceptDraw(socket.id);
    } catch (err) {
      log.error("game:draw:accept", "error", err);
    }
  });

  socket.on("game:draw:decline", () => {
    try {
      if (rateLimited("game:draw:decline")) return;
      manager.getGameForSocket(socket.id)?.declineDraw(socket.id);
    } catch (err) {
      log.error("game:draw:decline", "error", err);
    }
  });

  // --- Chat ---
  socket.on("game:chat:send", (data) => {
    try {
      if (rateLimited("game:chat:send")) return;
      if (!isValidChatMessage(data)) return;

      const room = manager.getGameForSocket(socket.id);
      if (!room) return;

      const color = room.getPlayerColor(socket.id);
      const player = color === "w" ? room.white : color === "b" ? room.black : null;
      const username = player?.info.username ?? "Spectator";

      io.to(room.id).emit("game:chat:message", {
        id: randomBytes(8).toString("hex"),
        sender: color,
        username,
        text: sanitizeChatMessage(data.text),
        timestamp: Date.now(),
      });
    } catch (err) {
      log.error("game:chat:send", "error", err);
    }
  });

  // --- Disconnect ---
  socket.on("disconnect", () => {
    try {
      const room = manager.getGameForSocket(socket.id);
      if (!room) return;

      const color = room.getPlayerColor(socket.id);
      if (color) {
        room.handleDisconnect(socket.id);
      } else {
        room.removeSpectator(socket.id);
      }

      manager.dissociateSocket(socket.id);
      rateLimiter.removeSocket(socket.id);
    } catch (err) {
      log.error("disconnect", "error", err);
    }
  });
}
