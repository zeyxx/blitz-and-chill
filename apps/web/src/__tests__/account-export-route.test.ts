import { describe, it, expect, vi, beforeEach } from "vitest";

const mockRequireAuth = vi.fn();
const mockFindAccountExportData = vi.fn();

vi.mock("@/lib/auth-guard", () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));

vi.mock("@/lib/repositories/account.repository", () => ({
  findAccountExportData: (...args: unknown[]) => mockFindAccountExportData(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/account/export/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/account/export", {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

const fakeExportData = {
  user: { id: "u1", name: "Test", email: "t@t.com", image: null, createdAt: new Date(), updatedAt: new Date(), emailVerified: false },
  rating: { userId: "u1", rating: 1500, rd: 200, volatility: 0.06, gamesPlayed: 10 },
  games: [
    {
      id: "g1", result: "1-0", endReason: "checkmate", pgn: null, moves: [],
      timeControl: { base: 300, increment: 3 }, whiteName: "Test", blackName: "Opp",
      whiteRating: 1500, blackRating: 1400, whiteId: "u1", blackId: "u2", createdAt: new Date(),
    },
  ],
  puzzleRating: { rating: 1600, rd: 150, puzzlesSolved: 42, puzzlesFailed: 8, bestStreak: 10 },
  puzzleAttempts: [{ puzzleId: "p1", success: true, timeMs: 5000, createdAt: new Date() }],
};

describe("GET /api/account/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 without auth", async () => {
    mockRequireAuth.mockResolvedValue(null);
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("returns full data export with attachment header", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindAccountExportData.mockResolvedValue(fakeExportData);

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toContain("blitzchill-data-export.json");

    const body = JSON.parse(await res.text());
    expect(body.user.name).toBe("Test");
    expect(body.rating.rating).toBe(1500);
    expect(body.games).toHaveLength(1);
    expect(body.puzzleRating.rating).toBe(1600);
    expect(body.puzzleAttempts).toHaveLength(1);
    expect(body.exportedAt).toBeDefined();
  });

  it("handles null rating and puzzleRating gracefully", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindAccountExportData.mockResolvedValue({ ...fakeExportData, rating: null, puzzleRating: null });

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const body = JSON.parse(await res.text());
    expect(body.rating).toBeNull();
    expect(body.puzzleRating).toBeNull();
  });

  it("returns 500 on repository error", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindAccountExportData.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest());
    expect(res.status).toBe(500);
  });
});
