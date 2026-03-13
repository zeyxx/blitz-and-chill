import type { PlayerInfo } from "@blitzchill/shared";
import { INITIAL_RATING, INITIAL_RD } from "@blitzchill/shared";
import { prisma } from "@blitzchill/db";
import { log } from "./logger.js";

/** Generate an anonymous player identity from a socket id. */
export function anonPlayer(socketId: string): PlayerInfo {
  const tag = socketId.slice(-4).toUpperCase();
  return {
    id: socketId,
    username: `Guest-${tag}`,
    rating: INITIAL_RATING,
    ratingDeviation: INITIAL_RD,
  };
}

/** Create an authenticated player identity. */
export function authenticatedPlayer(
  userId: string,
  username: string,
  rating: number,
  ratingDeviation: number
): PlayerInfo {
  return { id: userId, username, rating, ratingDeviation };
}

/** Load a player's rating from the database. Returns a PlayerInfo or falls back to defaults. */
export async function loadPlayerFromDb(
  userId: string,
  username: string
): Promise<PlayerInfo> {
  try {
    const dbRating = await prisma.rating.findUnique({ where: { userId } });
    if (dbRating) {
      return authenticatedPlayer(userId, username, dbRating.rating, dbRating.rd);
    }
    return authenticatedPlayer(userId, username, INITIAL_RATING, INITIAL_RD);
  } catch (err) {
    log.error("player", "failed to load rating from DB", err);
    return authenticatedPlayer(userId, username, INITIAL_RATING, INITIAL_RD);
  }
}
