import { prisma } from "@blitzchill/db";
import { calculateGlicko2, INITIAL_VOLATILITY } from "@blitzchill/shared";
import type { GameResult } from "@blitzchill/shared";
import type { GameRoom } from "../game/GameRoom.js";
import { log } from "../utils/logger.js";

/** Convert internal GameResult to standard PGN result string. */
function formatResult(result: GameResult): string {
  switch (result) {
    case "white_win": return "1-0";
    case "black_win": return "0-1";
    case "draw": return "1/2-1/2";
  }
}

/** Archive a completed game to the database. Fire-and-forget. */
export async function archiveGame(room: GameRoom): Promise<void> {
  const state = room.getState();
  if (!state.result || !state.endReason) return;

  try {
    await prisma.game.create({
      data: {
        whiteId: room.white?.info.id?.startsWith("c") ? room.white.info.id : null,
        blackId: room.black?.info.id?.startsWith("c") ? room.black.info.id : null,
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
        whiteName: room.white?.info.username ?? "Anonymous",
        blackName: room.black?.info.username ?? "Anonymous",
        whiteRating: room.white?.info.rating ?? null,
        blackRating: room.black?.info.rating ?? null,
      },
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

  // Only update for authenticated players (cuid IDs, not socket IDs)
  const whiteIsAuth = !w.info.id.includes("-") && w.info.id.length > 10;
  const blackIsAuth = !b.info.id.includes("-") && b.info.id.length > 10;

  if (!whiteIsAuth && !blackIsAuth) return;

  try {
    const whiteScore = state.result === "white_win" ? 1.0 : state.result === "draw" ? 0.5 : 0.0;
    const blackScore = 1.0 - whiteScore;

    // Load current ratings (with volatility) from DB
    const [whiteRating, blackRating] = await Promise.all([
      whiteIsAuth ? prisma.rating.findUnique({ where: { userId: w.info.id } }) : null,
      blackIsAuth ? prisma.rating.findUnique({ where: { userId: b.info.id } }) : null,
    ]);

    const wRating = whiteRating?.rating ?? w.info.rating;
    const wRd = whiteRating?.rd ?? w.info.ratingDeviation;
    const wVol = whiteRating?.volatility ?? INITIAL_VOLATILITY;
    const wGames = whiteRating?.gamesPlayed ?? 0;

    const bRating = blackRating?.rating ?? b.info.rating;
    const bRd = blackRating?.rd ?? b.info.ratingDeviation;
    const bVol = blackRating?.volatility ?? INITIAL_VOLATILITY;
    const bGames = blackRating?.gamesPlayed ?? 0;

    // Calculate new ratings
    const whiteNew = calculateGlicko2(
      { rating: wRating, rd: wRd, volatility: wVol },
      [{ opponentRating: bRating, opponentRd: bRd, score: whiteScore }]
    );

    const blackNew = calculateGlicko2(
      { rating: bRating, rd: bRd, volatility: bVol },
      [{ opponentRating: wRating, opponentRd: wRd, score: blackScore }]
    );

    // Upsert ratings
    const updates = [];

    if (whiteIsAuth) {
      updates.push(
        prisma.rating.upsert({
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
            gamesPlayed: wGames + 1,
          },
        })
      );
    }

    if (blackIsAuth) {
      updates.push(
        prisma.rating.upsert({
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
            gamesPlayed: bGames + 1,
          },
        })
      );
    }

    await Promise.all(updates);
    log.info("persistence", `updated ratings for game ${room.id}`);
  } catch (err) {
    log.error("persistence", "failed to update ratings", err);
  }
}
