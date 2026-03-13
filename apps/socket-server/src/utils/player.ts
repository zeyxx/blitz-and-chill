import type { PlayerInfo } from "@blitzchill/shared";
import { INITIAL_RATING, INITIAL_RD } from "@blitzchill/shared";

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
