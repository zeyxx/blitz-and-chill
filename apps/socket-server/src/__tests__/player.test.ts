import { describe, it, expect } from "vitest";
import { anonPlayer } from "../utils/player";
import { INITIAL_RATING, INITIAL_RD, INITIAL_VOLATILITY } from "@blitzchill/shared";

describe("anonPlayer", () => {
  it("generates username from last 4 chars of socketId", () => {
    const player = anonPlayer("abc-socket-1234");
    expect(player.username).toBe("Guest-1234");
  });

  it("uppercases the tag", () => {
    const player = anonPlayer("socket-abcd");
    expect(player.username).toBe("Guest-ABCD");
  });

  it("uses socketId as id", () => {
    const player = anonPlayer("my-socket-id");
    expect(player.id).toBe("my-socket-id");
  });

  it("assigns initial rating", () => {
    const player = anonPlayer("s1");
    expect(player.rating).toBe(INITIAL_RATING);
  });

  it("assigns initial RD", () => {
    const player = anonPlayer("s1");
    expect(player.ratingDeviation).toBe(INITIAL_RD);
  });

  it("handles short socketId", () => {
    const player = anonPlayer("ab");
    expect(player.username).toBe("Guest-AB");
  });

  it("assigns initial volatility", () => {
    const player = anonPlayer("s1");
    expect(player.volatility).toBe(INITIAL_VOLATILITY);
  });

  it("marks anonymous players as not authenticated", () => {
    const player = anonPlayer("s1");
    expect(player.isAuthenticated).toBe(false);
  });
});
