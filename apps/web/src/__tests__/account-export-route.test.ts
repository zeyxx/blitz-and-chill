import { describe, it, expect, vi } from "vitest";

const mockGetSession = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: {
    api: { getSession: (...args: unknown[]) => mockGetSession(...args) },
  },
}));

vi.mock("@blitzchill/db", () => ({
  prisma: {
    user: {
      findUnique: () => Promise.resolve({ id: "u1", name: "Test", email: "t@t.com", image: null, createdAt: new Date() }),
    },
    rating: {
      findUnique: () => Promise.resolve({ userId: "u1", rating: 1500, rd: 200, volatility: 0.06, gamesPlayed: 10 }),
    },
    game: {
      findMany: () => Promise.resolve([
        {
          id: "g1", result: "1-0", endReason: "checkmate", pgn: "1. e4", moves: [],
          timeControl: { base: 300, increment: 3 }, whiteName: "Test", blackName: "Opp",
          whiteRating: 1500, blackRating: 1400, whiteId: "u1", blackId: "u2", createdAt: new Date(),
        },
      ]),
    },
    puzzleRating: {
      findUnique: () => Promise.resolve({ rating: 1600, rd: 150, puzzlesSolved: 42, puzzlesFailed: 8, bestStreak: 10 }),
    },
    puzzleAttempt: {
      findMany: () => Promise.resolve([
        { puzzleId: "p1", success: true, timeMs: 5000, createdAt: new Date() },
      ]),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: () => Promise.resolve(new Headers()),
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

describe("GET /api/account/export", () => {
  it("returns full data export with attachment header", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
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
});
