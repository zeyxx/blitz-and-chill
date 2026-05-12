import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetSession = vi.fn();
const mockRatingFindUnique = vi.fn();
const mockGameCount = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: {
    api: { getSession: (...args: unknown[]) => mockGetSession(...args) },
  },
}));

vi.mock("@blitzchill/db", () => ({
  prisma: {
    rating: {
      findUnique: (...args: unknown[]) => mockRatingFindUnique(...args),
    },
    game: {
      count: (...args: unknown[]) => mockGameCount(...args),
      findMany: () => Promise.resolve([]),
    },
    puzzleRating: {
      findUnique: () => Promise.resolve(null),
    },
    puzzleAttempt: {
      findMany: () => Promise.resolve([]),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: () => Promise.resolve(new Headers()),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/profile/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/profile", {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

describe("GET /api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 without auth", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("returns profile with rating and stats", async () => {
    mockGetSession.mockResolvedValue({
      user: { id: "u1", name: "Alice", email: "a@b.com", image: null },
    });
    mockRatingFindUnique.mockResolvedValue({
      userId: "u1", rating: 1523.7, rd: 150.3, gamesPlayed: 42,
    });
    // computeStats calls prisma.game.count 3 times (wins, losses, draws)
    mockGameCount
      .mockResolvedValueOnce(20)  // wins
      .mockResolvedValueOnce(15)  // losses
      .mockResolvedValueOnce(7);  // draws

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.user.name).toBe("Alice");
    expect(body.rating.rating).toBe(1524); // Math.round
    expect(body.rating.rd).toBe(150);
    expect(body.rating.gamesPlayed).toBe(42);
    expect(body.stats.wins).toBe(20);
    expect(body.stats.losses).toBe(15);
    expect(body.stats.draws).toBe(7);
    expect(body.stats.total).toBe(42);
  });

  it("returns null rating for unrated player", async () => {
    mockGetSession.mockResolvedValue({
      user: { id: "u1", name: "Newbie", email: "n@b.com", image: null },
    });
    mockRatingFindUnique.mockResolvedValue(null);
    mockGameCount.mockResolvedValue(0);

    const res = await GET(makeRequest());
    const body = await res.json();
    expect(body.rating).toBeNull();
    expect(body.stats.total).toBe(0);
  });

  it("returns 500 on database error", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1", name: "A", email: "a@b.com", image: null } });
    mockRatingFindUnique.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest());
    expect(res.status).toBe(500);
  });
});
