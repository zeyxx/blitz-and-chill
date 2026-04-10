import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUpsert = vi.fn();
const mockRatingUpsert = vi.fn();
const mockFindUnique = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    game: {
      upsert: (...args: unknown[]) => mockUpsert(...args),
    },
    rating: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      upsert: (...args: unknown[]) => mockRatingUpsert(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

vi.mock("../utils/logger", () => ({
  log: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import { archiveGame, updateRatings } from "../services/persistence";
import { log } from "../utils/logger";
import { GameRoom } from "../game/GameRoom";
import type { TimeControl } from "@blitzchill/shared";

const TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

function createRoomWithPlayers(opts?: {
  whiteAuth?: boolean;
  blackAuth?: boolean;
  result?: "white_win" | "black_win" | "draw";
}) {
  const room = new GameRoom("room-1", { mode: "online", timeControl: TC, stake: 0 });
  room.addPlayer("s1", {
    id: opts?.whiteAuth !== false ? "white-user-id" : "s1",
    username: "WhitePlayer",
    rating: 1500,
    ratingDeviation: 200,
    volatility: 0.06,
    isAuthenticated: opts?.whiteAuth !== false,
  });
  room.addPlayer("s2", {
    id: opts?.blackAuth !== false ? "black-user-id" : "s2",
    username: "BlackPlayer",
    rating: 1400,
    ratingDeviation: 200,
    volatility: 0.06,
    isAuthenticated: opts?.blackAuth !== false,
  });

  // Play a quick game to get a result
  if (opts?.result) {
    // We need to set up the room to have a result
    // The simplest way is to resign
    if (opts.result === "white_win") {
      room.resign("s2"); // black resigns
    } else if (opts.result === "black_win") {
      room.resign("s1"); // white resigns
    }
    // Draw would need draw agreement which is more complex
  }

  return room;
}

describe("archiveGame", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("archives a completed game with upsert", async () => {
    mockUpsert.mockResolvedValue({});
    const room = createRoomWithPlayers({ result: "white_win" });

    await archiveGame(room);

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "room-1" },
        create: expect.objectContaining({
          id: "room-1",
          whiteId: "white-user-id",
          blackId: "black-user-id",
          result: "1-0",
          endReason: "resignation",
          whiteName: "WhitePlayer",
          blackName: "BlackPlayer",
        }),
        update: {},
      })
    );
    expect(log.info).toHaveBeenCalledWith("persistence", "archived game room-1");
  });

  it("sets null IDs for anonymous players", async () => {
    mockUpsert.mockResolvedValue({});
    const room = createRoomWithPlayers({ whiteAuth: false, blackAuth: false, result: "white_win" });

    await archiveGame(room);

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          whiteId: null,
          blackId: null,
        }),
      })
    );
  });

  it("does nothing if game has no result", async () => {
    const room = new GameRoom("room-2", { mode: "online", timeControl: TC, stake: 0 });
    room.addPlayer("s1", { id: "s1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });

    await archiveGame(room);

    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it("logs error on database failure", async () => {
    mockUpsert.mockRejectedValue(new Error("DB connection lost"));
    const room = createRoomWithPlayers({ result: "white_win" });

    await archiveGame(room);

    expect(log.error).toHaveBeenCalledWith("persistence", "failed to archive game", expect.any(Error));
  });
});

describe("updateRatings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: no existing rating row — code falls back to PlayerInfo values
    mockFindUnique.mockResolvedValue(null);
    mockTransaction.mockImplementation((callback: (tx: unknown) => Promise<unknown>) =>
      callback({
        rating: {
          findUnique: (...args: unknown[]) => mockFindUnique(...args),
          upsert: (...args: unknown[]) => mockRatingUpsert(...args),
        },
      })
    );
  });

  it("updates ratings for both authenticated players", async () => {
    mockRatingUpsert.mockResolvedValue({});
    const room = createRoomWithPlayers({ result: "white_win" });

    await updateRatings(room);

    // Should upsert for both players
    expect(mockRatingUpsert).toHaveBeenCalledTimes(2);

    // White player upsert
    expect(mockRatingUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "white-user-id" },
        create: expect.objectContaining({
          userId: "white-user-id",
          gamesPlayed: 1,
        }),
        update: expect.objectContaining({
          gamesPlayed: { increment: 1 },
        }),
      })
    );

    // Black player upsert
    expect(mockRatingUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "black-user-id" },
        create: expect.objectContaining({
          userId: "black-user-id",
          gamesPlayed: 1,
        }),
        update: expect.objectContaining({
          gamesPlayed: { increment: 1 },
        }),
      })
    );

    expect(log.info).toHaveBeenCalledWith("persistence", expect.stringContaining("updated ratings"));
  });

  it("winner gets higher rating than loser", async () => {
    mockRatingUpsert.mockResolvedValue({});
    const room = createRoomWithPlayers({ result: "white_win" });

    await updateRatings(room);

    const calls = mockRatingUpsert.mock.calls;
    const whiteCall = calls.find((c: unknown[]) => (c[0] as { where: { userId: string } }).where.userId === "white-user-id");
    const blackCall = calls.find((c: unknown[]) => (c[0] as { where: { userId: string } }).where.userId === "black-user-id");

    const whiteNewRating = (whiteCall![0] as { create: { rating: number } }).create.rating;
    const blackNewRating = (blackCall![0] as { create: { rating: number } }).create.rating;

    // Winner should have higher new rating
    expect(whiteNewRating).toBeGreaterThan(1500);
    expect(blackNewRating).toBeLessThan(1400);
  });

  it("skips update when both players are anonymous", async () => {
    const room = createRoomWithPlayers({ whiteAuth: false, blackAuth: false, result: "white_win" });

    await updateRatings(room);

    expect(mockRatingUpsert).not.toHaveBeenCalled();
  });

  it("only updates authenticated player when one is anonymous", async () => {
    mockRatingUpsert.mockResolvedValue({});
    const room = createRoomWithPlayers({ whiteAuth: true, blackAuth: false, result: "white_win" });

    await updateRatings(room);

    expect(mockRatingUpsert).toHaveBeenCalledTimes(1);
    expect(mockRatingUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "white-user-id" },
      })
    );
  });

  it("does nothing if game has no result", async () => {
    const room = new GameRoom("room-2", { mode: "online", timeControl: TC, stake: 0 });
    room.addPlayer("s1", { id: "u1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: true });

    await updateRatings(room);

    expect(mockRatingUpsert).not.toHaveBeenCalled();
  });

  it("does nothing if only one player joined", async () => {
    const room = new GameRoom("room-3", { mode: "online", timeControl: TC, stake: 0 });
    room.addPlayer("s1", { id: "u1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: true });

    await updateRatings(room);

    expect(mockRatingUpsert).not.toHaveBeenCalled();
  });

  it("logs error on database failure", async () => {
    mockTransaction.mockRejectedValue(new Error("DB connection lost"));
    const room = createRoomWithPlayers({ result: "white_win" });

    await updateRatings(room);

    expect(log.error).toHaveBeenCalledWith("persistence", "failed to update ratings", expect.any(Error));
  });

  it("uses Serializable isolation for rating updates", async () => {
    mockRatingUpsert.mockResolvedValue({});
    const room = createRoomWithPlayers({ result: "white_win" });

    await updateRatings(room);

    expect(mockTransaction).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ isolationLevel: "Serializable" })
    );
  });

  it("retries serialization conflicts before succeeding", async () => {
    const conflict = Object.assign(new Error("serialization conflict"), { code: "P2034" });
    mockTransaction
      .mockRejectedValueOnce(conflict)
      .mockImplementationOnce((callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          rating: {
            findUnique: (...args: unknown[]) => mockFindUnique(...args),
            upsert: (...args: unknown[]) => mockRatingUpsert(...args),
          },
        })
      );

    const room = createRoomWithPlayers({ result: "white_win" });
    await updateRatings(room);

    expect(mockTransaction).toHaveBeenCalledTimes(2);
    expect(log.warn).toHaveBeenCalledWith(
      "persistence",
      expect.stringContaining("serialization conflict updating ratings"),
      conflict
    );
    expect(log.info).toHaveBeenCalledWith("persistence", expect.stringContaining("updated ratings"));
  });
});
