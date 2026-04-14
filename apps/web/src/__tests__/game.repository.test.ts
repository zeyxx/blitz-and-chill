import { describe, it, expect, vi, beforeEach } from "vitest";
import { FINISHED_GAME_STATUSES } from "@blitzchill/shared";

const mockFindFirst = vi.fn();
const mockFindMany = vi.fn();
const mockCount = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    game: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      findMany: (...args: unknown[]) => mockFindMany(...args),
      count: (...args: unknown[]) => mockCount(...args),
    },
  },
}));

import { findPublicGame, findUserGames, findUserAllGames } from "../lib/repositories/game.repository";

describe("game.repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("findPublicGame", () => {
    it("queries with finished statuses and no soft-deleted rows", async () => {
      mockFindFirst.mockResolvedValue(null);
      await findPublicGame("AbCd1234");
      expect(mockFindFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: "AbCd1234",
            status: { in: expect.arrayContaining([...FINISHED_GAME_STATUSES]) },
            deletedAt: null,
          }),
        })
      );
    });

    it("returns the game when found", async () => {
      const game = { id: "AbCd1234", result: "1-0" };
      mockFindFirst.mockResolvedValue(game);
      const result = await findPublicGame("AbCd1234");
      expect(result).toBe(game);
    });

    it("returns null when not found", async () => {
      mockFindFirst.mockResolvedValue(null);
      const result = await findPublicGame("AbCd1234");
      expect(result).toBeNull();
    });
  });

  describe("findUserGames", () => {
    it("filters by userId on both sides, excludes soft-deleted", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);
      await findUserGames("u1", 1, 20);

      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ whiteId: "u1" }, { blackId: "u1" }],
            deletedAt: null,
          }),
        })
      );
    });

    it("applies correct pagination: page 1", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);
      await findUserGames("u1", 1, 20);
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 20 })
      );
    });

    it("applies correct pagination: page 2", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(25);
      await findUserGames("u1", 2, 20);
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 20 })
      );
    });

    it("returns games and total", async () => {
      const games = [{ id: "g1" }];
      mockFindMany.mockResolvedValue(games);
      mockCount.mockResolvedValue(42);
      const result = await findUserGames("u1", 1, 20);
      expect(result.games).toBe(games);
      expect(result.total).toBe(42);
    });
  });

  describe("findUserAllGames", () => {
    it("returns all user games excluding soft-deleted", async () => {
      mockFindMany.mockResolvedValue([]);
      await findUserAllGames("u1");
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ whiteId: "u1" }, { blackId: "u1" }],
            deletedAt: null,
          }),
        })
      );
    });
  });
});
