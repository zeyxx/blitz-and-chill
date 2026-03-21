import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    rating: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/leaderboard/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/leaderboard", {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

describe("GET /api/leaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns ranked leaderboard", async () => {
    mockFindMany.mockResolvedValue([
      { rating: 1800.5, gamesPlayed: 100, user: { id: "u1", name: "GM", image: null } },
      { rating: 1600.3, gamesPlayed: 50, user: { id: "u2", name: "IM", image: null } },
    ]);

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.leaderboard).toHaveLength(2);
    expect(body.leaderboard[0].rank).toBe(1);
    expect(body.leaderboard[0].name).toBe("GM");
    expect(body.leaderboard[0].rating).toBe(1801); // Math.round
    expect(body.leaderboard[1].rank).toBe(2);
    expect(body.leaderboard[1].rating).toBe(1600);
  });

  it("returns empty leaderboard when no players", async () => {
    mockFindMany.mockResolvedValue([]);

    const res = await GET(makeRequest());
    const body = await res.json();
    expect(body.leaderboard).toHaveLength(0);
  });

  it("queries only players with games played > 0", async () => {
    mockFindMany.mockResolvedValue([]);

    await GET(makeRequest());

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { gamesPlayed: { gt: 0 } },
        orderBy: { rating: "desc" },
        take: 100,
      })
    );
  });

  it("returns 500 on database error", async () => {
    mockFindMany.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest());
    expect(res.status).toBe(500);
  });
});
