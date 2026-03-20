import type { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  GameResult,
  PlayerInfo,
} from "@blitzchill/shared";
import { calculateGlicko2 } from "@blitzchill/shared";
import type { GameRoom } from "../game/GameRoom.js";
import { archiveGame, updateRatings } from "../services/persistence.js";
import { log } from "./logger.js";

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

/** Compute rating changes for both players after a game. */
function computeRatingChanges(
  white: PlayerInfo,
  black: PlayerInfo,
  result: GameResult
): { whiteChange: number; blackChange: number } {
  const whiteScore = result === "white_win" ? 1.0 : result === "draw" ? 0.5 : 0.0;
  const blackScore = 1.0 - whiteScore;

  const whiteNew = calculateGlicko2(
    { rating: white.rating, rd: white.ratingDeviation, volatility: white.volatility },
    [{ opponentRating: black.rating, opponentRd: black.ratingDeviation, score: whiteScore }]
  );

  const blackNew = calculateGlicko2(
    { rating: black.rating, rd: black.ratingDeviation, volatility: black.volatility },
    [{ opponentRating: white.rating, opponentRd: white.ratingDeviation, score: blackScore }]
  );

  return {
    whiteChange: Math.round(whiteNew.rating - white.rating),
    blackChange: Math.round(blackNew.rating - black.rating),
  };
}

/** Wire a GameRoom's callbacks to emit Socket.IO events to the room. */
export function wireRoomEvents(io: TypedServer, room: GameRoom): void {
  const rid = room.id;

  room.onMove = (move, fen, turn, clock) => {
    io.to(rid).emit("game:moved", { move, fen, turn, clock });
  };

  room.onGameOver = (result, reason) => {
    let whiteRatingChange: number | undefined;
    let blackRatingChange: number | undefined;

    const w = room.white?.info;
    const b = room.black?.info;

    if (w && b && result !== null) {
      const changes = computeRatingChanges(w, b, result);
      whiteRatingChange = changes.whiteChange;
      blackRatingChange = changes.blackChange;
    }

    io.to(rid).emit("game:over", { result, reason, whiteRatingChange, blackRatingChange });

    // Fire-and-forget: persist game + update ratings
    archiveGame(room).catch((err) => log.error("persistence", "archiveGame failed", err));
    updateRatings(room).catch((err) => log.error("persistence", "updateRatings failed", err));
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
