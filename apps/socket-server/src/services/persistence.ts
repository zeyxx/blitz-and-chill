import { prisma } from "@blitzchill/db";
import { calculateGlicko2 } from "@blitzchill/shared";
import type { GameResult } from "@blitzchill/shared";
import type { GameRoom } from "../game/GameRoom.js";
import { log } from "../utils/logger.js";

const MAX_RATING_TX_RETRIES = 3;

/** Convert internal GameResult to standard PGN result string. */
function formatResult(result: GameResult): string {
  switch (result) {
    case "white_win": return "1-0";
    case "black_win": return "0-1";
    case "draw": return "1/2-1/2";
  }
}

function isRetryableSerializationError(err: unknown): boolean {
  return typeof err === "object"
    && err !== null
    && "code" in err
    && err.code === "P2034";
}

/**
 * Archive a completed game to the database. Fire-and-forget.
 * Uses room.id as the Game primary key + upsert for horizontal-scaling safety:
 * if two replicas both call archiveGame for the same room, the second is a no-op.
 */
export async function archiveGame(room: GameRoom): Promise<void> {
  const state = room.getState();
  if (!state.result || !state.endReason) return;

  try {
    const w = room.white;
    const b = room.black;

    const gameData = {
      status: "COMPLETED" as const,
      whiteId: w?.info.isAuthenticated ? w.info.id : null,
      blackId: b?.info.isAuthenticated ? b.info.id : null,
      result: formatResult(state.result),
      endReason: state.endReason,
      moves: state.moves.map((m) => ({
        san: m.san,
        fen: m.fen,
        timeMs: m.timeSpentMs,
      })),
      timeControl: {
        base: state.config.timeControl.base,
        increment: state.config.timeControl.increment,
      },
      whiteName: w?.info.username ?? "Anonymous",
      blackName: b?.info.username ?? "Anonymous",
      whiteRating: w?.info.rating ?? null,
      blackRating: b?.info.rating ?? null,
    };

    // Upsert with room.id as PK — safe for multi-replica environments.
    // If the game already exists (archived by another replica), update is a no-op
    // since the data is identical.
    await prisma.game.upsert({
      where: { id: room.id },
      create: { id: room.id, ...gameData },
      update: {},
    });
    log.info("persistence", `archived game ${room.id}`);
  } catch (err) {
    log.error("persistence", "failed to archive game", err);
  }
}

/** Update ratings for both players after a game. Skips anonymous players. */
export async function updateRatings(room: GameRoom): Promise<void> {
  const state = room.getState();
  if (!state.result) return;

  const w = room.white;
  const b = room.black;
  if (!w || !b) return;

  const whiteIsAuth = w.info.isAuthenticated;
  const blackIsAuth = b.info.isAuthenticated;

  if (!whiteIsAuth && !blackIsAuth) return;

  try {
    const whiteScore = state.result === "white_win" ? 1.0 : state.result === "draw" ? 0.5 : 0.0;
    const blackScore = 1.0 - whiteScore;

    for (let attempt = 1; attempt <= MAX_RATING_TX_RETRIES; attempt++) {
      try {
        await prisma.$transaction(async (tx) => {
          // Read + write under Serializable isolation so concurrent completions
          // for the same player cannot both commit from the same snapshot.
          const [wRow, bRow] = await Promise.all([
            whiteIsAuth ? tx.rating.findUnique({ where: { userId: w.info.id } }) : Promise.resolve(null),
            blackIsAuth ? tx.rating.findUnique({ where: { userId: b.info.id } }) : Promise.resolve(null),
          ]);

          const wRating = wRow?.rating ?? w.info.rating;
          const wRd = wRow?.rd ?? w.info.ratingDeviation;
          const wVol = wRow?.volatility ?? w.info.volatility;
          const bRating = bRow?.rating ?? b.info.rating;
          const bRd = bRow?.rd ?? b.info.ratingDeviation;
          const bVol = bRow?.volatility ?? b.info.volatility;

          const whiteNew = calculateGlicko2(
            { rating: wRating, rd: wRd, volatility: wVol },
            [{ opponentRating: bRating, opponentRd: bRd, score: whiteScore }]
          );

          const blackNew = calculateGlicko2(
            { rating: bRating, rd: bRd, volatility: bVol },
            [{ opponentRating: wRating, opponentRd: wRd, score: blackScore }]
          );

          const updates = [];

          if (whiteIsAuth) {
            updates.push(
              tx.rating.upsert({
                where: { userId: w.info.id },
                create: {
                  userId: w.info.id,
                  rating: whiteNew.rating,
                  rd: whiteNew.rd,
                  volatility: whiteNew.volatility,
                  gamesPlayed: 1,
                },
                update: {
                  rating: whiteNew.rating,
                  rd: whiteNew.rd,
                  volatility: whiteNew.volatility,
                  gamesPlayed: { increment: 1 },
                },
              })
            );
          }

          if (blackIsAuth) {
            updates.push(
              tx.rating.upsert({
                where: { userId: b.info.id },
                create: {
                  userId: b.info.id,
                  rating: blackNew.rating,
                  rd: blackNew.rd,
                  volatility: blackNew.volatility,
                  gamesPlayed: 1,
                },
                update: {
                  rating: blackNew.rating,
                  rd: blackNew.rd,
                  volatility: blackNew.volatility,
                  gamesPlayed: { increment: 1 },
                },
              })
            );
          }

          await Promise.all(updates);
        }, { isolationLevel: "Serializable" });
        break;
      } catch (err) {
        if (!isRetryableSerializationError(err) || attempt === MAX_RATING_TX_RETRIES) {
          throw err;
        }
        log.warn("persistence", `serialization conflict updating ratings for ${room.id}, retry ${attempt}/${MAX_RATING_TX_RETRIES}`, err);
      }
    }

    log.info("persistence", `updated ratings for game ${room.id}`);
  } catch (err) {
    log.error("persistence", "failed to update ratings", err);
  }
}
