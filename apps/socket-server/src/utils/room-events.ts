import type { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  GameResult,
} from "@blitzchill/shared";
import { calculateGlicko2, INITIAL_VOLATILITY } from "@blitzchill/shared";
import type { GameRoom } from "../game/GameRoom.js";
import { archiveGame, updateRatings } from "../services/persistence.js";

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

/** Compute rating changes for both players after a game. */
function computeRatingChanges(
  whiteRating: number,
  whiteRd: number,
  blackRating: number,
  blackRd: number,
  result: GameResult
): { whiteChange: number; blackChange: number } {
  const whiteScore = result === "white_win" ? 1.0 : result === "draw" ? 0.5 : 0.0;
  const blackScore = 1.0 - whiteScore;

  const whiteNew = calculateGlicko2(
    { rating: whiteRating, rd: whiteRd, volatility: INITIAL_VOLATILITY },
    [{ opponentRating: blackRating, opponentRd: blackRd, score: whiteScore }]
  );

  const blackNew = calculateGlicko2(
    { rating: blackRating, rd: blackRd, volatility: INITIAL_VOLATILITY },
    [{ opponentRating: whiteRating, opponentRd: whiteRd, score: blackScore }]
  );

  return {
    whiteChange: Math.round(whiteNew.rating - whiteRating),
    blackChange: Math.round(blackNew.rating - blackRating),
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
      const changes = computeRatingChanges(
        w.rating, w.ratingDeviation, b.rating, b.ratingDeviation, result
      );
      whiteRatingChange = changes.whiteChange;
      blackRatingChange = changes.blackChange;
    }

    io.to(rid).emit("game:over", { result, reason, whiteRatingChange, blackRatingChange });

    // Fire-and-forget: persist game + update ratings
    archiveGame(room).catch(() => {});
    updateRatings(room).catch(() => {});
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
