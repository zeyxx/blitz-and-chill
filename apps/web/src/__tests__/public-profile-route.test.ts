import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUserFindUnique = vi.fn();
const mockRatingFindUnique = vi.fn();
const mockGameCount = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
    rating: {
      findUnique: (...args: unknown[]) => mockRatingFindUnique(...args),
    },
    game: {
      count: (...args: unknown[]) => mockGameCount(...args),
    },
  },
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/profile/[userId]/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/profile/u1", {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

describe("GET /api/profile/[userId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns public profile with rating and stats", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u1", name: "Alice", image: null, createdAt: new Date("2025-01-01"),
    });
    mockRatingFindUnique.mockResolvedValue({
      userId: "u1", rating: 1600.2, rd: 100, gamesPlayed: 50,
    });
    mockGameCount
      .mockResolvedValueOnce(30)  // wins
      .mockResolvedValueOnce(15)  // losses
      .mockResolvedValueOnce(5);  // draws

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.user.name).toBe("Alice");
    expect(body.user.id).toBe("u1");
    // Should NOT include email (public profile)
    expect(body.user.email).toBeUndefined();
    expect(body.rating.rating).toBe(1600);
    expect(body.stats.wins).toBe(30);
    expect(body.stats.total).toBe(50);
  });

  it("returns 404 when user not found", async () => {
    mockUserFindUnique.mockResolvedValue(null);

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "nonexistent" }) });
    expect(res.status).toBe(404);
  });

  it("returns null rating for unrated user", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u1", name: "Newbie", image: null, createdAt: new Date(),
    });
    mockRatingFindUnique.mockResolvedValue(null);
    mockGameCount.mockResolvedValue(0);

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    const body = await res.json();
    expect(body.rating).toBeNull();
    expect(body.stats.total).toBe(0);
  });

  it("returns 500 on database error", async () => {
    mockUserFindUnique.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    expect(res.status).toBe(500);
  });
});
