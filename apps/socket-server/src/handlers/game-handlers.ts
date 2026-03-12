import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  PlayerInfo,
} from "@blitzchill/shared";
import { INITIAL_RATING, INITIAL_RD } from "@blitzchill/shared";
import { GameManager } from "../game/GameManager.js";
import { GameRoom } from "../game/GameRoom.js";

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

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

/**
 * Register all game-related event handlers on a socket.
 */
export function registerGameHandlers(
  io: TypedServer,
  socket: TypedSocket,
  manager: GameManager
): void {
  // --- Create a new game (challenge link flow) ---
  socket.on("game:create", (data, ack) => {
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
  });

  // --- Join an existing game ---
  socket.on("game:join", (data, ack) => {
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
      ack(room.getState());

      // If game just started (both players present), broadcast full state
      if (room.status === "active") {
        io.to(room.id).emit("game:state", room.getState());
      }
    } else {
      // Join as spectator
      room.addSpectator(socket.id);
      ack(room.getState());
    }
  });

  // --- Submit a move ---
  socket.on("game:move", (moveData, ack) => {
    const room = manager.getGameForSocket(socket.id);
    if (!room) {
      ack({ valid: false, error: "invalid_data" });
      return;
    }
    ack(room.makeMove(socket.id, moveData));
  });

  // --- Resign ---
  socket.on("game:resign", () => {
    manager.getGameForSocket(socket.id)?.resign(socket.id);
  });

  // --- Draw flow ---
  socket.on("game:draw:offer", () => {
    manager.getGameForSocket(socket.id)?.offerDraw(socket.id);
  });

  socket.on("game:draw:accept", () => {
    manager.getGameForSocket(socket.id)?.acceptDraw(socket.id);
  });

  socket.on("game:draw:decline", () => {
    manager.getGameForSocket(socket.id)?.declineDraw(socket.id);
  });

  // --- Disconnect ---
  socket.on("disconnect", () => {
    const room = manager.getGameForSocket(socket.id);
    if (!room) return;

    const color = room.getPlayerColor(socket.id);
    if (color) {
      room.handleDisconnect(socket.id);
    } else {
      room.removeSpectator(socket.id);
    }

    manager.dissociateSocket(socket.id);
  });
}
