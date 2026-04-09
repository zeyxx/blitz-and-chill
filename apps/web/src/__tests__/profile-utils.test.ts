import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCount = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    game: {
      count: (...args: unknown[]) => mockCount(...args),
    },
  },
}));

import { computeStats } from "../lib/profile-utils";

describe("computeStats", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns wins, losses, draws, and total", async () => {
    mockCount
      .mockResolvedValueOnce(10)  // wins
      .mockResolvedValueOnce(5)   // losses
      .mockResolvedValueOnce(3);  // draws

    const stats = await computeStats("u1");
    expect(stats.wins).toBe(10);
    expect(stats.losses).toBe(5);
    expect(stats.draws).toBe(3);
    expect(stats.total).toBe(18);
  });

  it("returns all zeros for new player", async () => {
    mockCount.mockResolvedValue(0);

    const stats = await computeStats("new-user");
    expect(stats.wins).toBe(0);
    expect(stats.losses).toBe(0);
    expect(stats.draws).toBe(0);
    expect(stats.total).toBe(0);
  });

  it("queries correct win conditions (white wins as white, black wins as black)", async () => {
    mockCount.mockResolvedValue(0);

    await computeStats("u1");

    // First call: wins (white win as white OR black win as black)
    expect(mockCount).toHaveBeenNthCalledWith(1, {
      where: {
        OR: [
          { whiteId: "u1", result: "1-0" },
          { blackId: "u1", result: "0-1" },
        ],
        deletedAt: null,
      },
    });

    // Second call: losses (black win as white OR white win as black)
    expect(mockCount).toHaveBeenNthCalledWith(2, {
      where: {
        OR: [
          { whiteId: "u1", result: "0-1" },
          { blackId: "u1", result: "1-0" },
        ],
        deletedAt: null,
      },
    });

    // Third call: draws
    expect(mockCount).toHaveBeenNthCalledWith(3, {
      where: {
        OR: [{ whiteId: "u1" }, { blackId: "u1" }],
        result: "1/2-1/2",
        deletedAt: null,
      },
    });
  });

  it("makes exactly 3 parallel count queries", async () => {
    mockCount.mockResolvedValue(0);
    await computeStats("u1");
    expect(mockCount).toHaveBeenCalledTimes(3);
  });
});
