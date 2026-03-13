import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  PlayerInfo,
  TimeControl,
  MoveData,
} from "@blitzchill/shared";
import { INITIAL_RATING, INITIAL_RD } from "@blitzchill/shared";
import { GameManager } from "../game/GameManager.js";
import { GameRoom } from "../game/GameRoom.js";
import { RateLimiter } from "../middleware/rate-limiter.js";

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

// --- Input validation helpers ---

function isValidTimeControl(tc: unknown): tc is TimeControl {
  if (!tc || typeof tc !== "object") return false;
  const t = tc as Record<string, unknown>;
  return (
    typeof t.base === "number" &&
    t.base > 0 &&
    t.base <= 10800 &&
    typeof t.increment === "number" &&
    t.increment >= 0 &&
    t.increment <= 180 &&
    typeof t.label === "string" &&
    typeof t.preset === "string"
  );
}

function isValidMoveData(data: unknown): data is MoveData {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.from !== "string" || typeof d.to !== "string") return false;
  // Squares are 2 chars: file (a-h) + rank (1-8)
  const squareRe = /^[a-h][1-8]$/;
  if (!squareRe.test(d.from) || !squareRe.test(d.to)) return false;
  if (d.promotion !== undefined && !["q", "r", "b", "n"].includes(d.promotion as string)) return false;
  return true;
}

function isValidGameId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 32;
}

/** Generate an anonymous player identity. */
function anonPlayer(socketId: string): PlayerInfo {
  const tag = socketId.slice(-4).toUpperCase();
  return {
    id: socketId,
    username: `Guest-${tag}`,
    rating: INITIAL_RATING,
    ratingDeviation: INITIAL_RD,
  };
}

/** Wire a GameRoom's callbacks to emit Socket.IO events to the room. */
function wireRoomEvents(io: TypedServer, room: GameRoom): void {
  const rid = room.id;

  room.onMove = (move, fen, turn, clock) => {
    io.to(rid).emit("game:moved", { move, fen, turn, clock });
  };

  room.onGameOver = (result, reason) => {
    io.to(rid).emit("game:over", { result, reason });
  };

  room.onDrawOffered = (from) => {
    io.to(rid).emit("game:draw:offered", { from });
  };

  room.onDrawDeclined = () => {
    io.to(rid).emit("game:draw:declined");
  };

  room.onClockSync = (clock) => {
    io.to(rid).emit("game:clock", clock);
  };

  room.onDisconnect = (_socketId, gracePeriodMs) => {
    io.to(rid).emit("game:opponent:disconnected", { gracePeriodMs });
  };

  room.onReconnect = () => {
    io.to(rid).emit("game:opponent:reconnected");
  };

  room.onSpectators = (count) => {
    io.to(rid).emit("game:spectators", { count });
  };
}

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
  /** Check rate limit; emit error and return true if blocked. */
  function rateLimited(event: string): boolean {
    if (!rateLimiter.check(socket.id, event)) {
      emitError(socket, "rate_limited", "Too many requests, slow down");
      return true;
    }
    return false;
  }

  // --- Create a new game (challenge link flow) ---
  socket.on("game:create", (data, ack) => {
    try {
      if (rateLimited("game:create")) { ack({ gameId: "" }); return; }
      if (!data || !isValidTimeControl(data.timeControl)) {
        emitError(socket, "invalid_data", "Invalid time control");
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
      const player = anonPlayer(socket.id);
      room.addPlayer(socket.id, player);

      socket.join(room.id);
      manager.associateSocket(socket.id, room.id);

      ack({ gameId: room.id });
    } catch (err) {
      console.error("[game:create] error:", err);
      emitError(socket, "server_error", "Failed to create game");
      ack({ gameId: "" });
    }
  });

  // --- Join an existing game ---
  socket.on("game:join", (data, ack) => {
    try {
      if (rateLimited("game:join")) { ack(null); return; }
      if (!data || !isValidGameId(data.gameId)) {
        ack(null);
        return;
      }

      const room = manager.getGame(data.gameId);
      if (!room) {
        ack(null);
        return;
      }

      const player = anonPlayer(socket.id);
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
      console.error("[game:join] error:", err);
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
      console.error("[game:move] error:", err);
      ack({ valid: false, error: "invalid_data" });
    }
  });

  // --- Resign ---
  socket.on("game:resign", () => {
    try {
      if (rateLimited("game:resign")) return;
      manager.getGameForSocket(socket.id)?.resign(socket.id);
    } catch (err) {
      console.error("[game:resign] error:", err);
    }
  });

  // --- Draw flow ---
  socket.on("game:draw:offer", () => {
    try {
      if (rateLimited("game:draw:offer")) return;
      manager.getGameForSocket(socket.id)?.offerDraw(socket.id);
    } catch (err) {
      console.error("[game:draw:offer] error:", err);
    }
  });

  socket.on("game:draw:accept", () => {
    try {
      if (rateLimited("game:draw:accept")) return;
      manager.getGameForSocket(socket.id)?.acceptDraw(socket.id);
    } catch (err) {
      console.error("[game:draw:accept] error:", err);
    }
  });

  socket.on("game:draw:decline", () => {
    try {
      if (rateLimited("game:draw:decline")) return;
      manager.getGameForSocket(socket.id)?.declineDraw(socket.id);
    } catch (err) {
      console.error("[game:draw:decline] error:", err);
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
      console.error("[disconnect] error:", err);
    }
  });
}
