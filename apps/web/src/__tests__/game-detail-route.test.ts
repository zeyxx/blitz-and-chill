import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindUnique = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    game: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/games/[gameId]/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/games/g1", {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

const fakeGame = {
  id: "g1",
  result: "1-0",
  endReason: "checkmate",
  whiteName: "Alice",
  blackName: "Bob",
  whiteRating: 1500,
  blackRating: 1400,
  moves: [{ san: "e4", fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1", timeMs: 1000 }],
  timeControl: { base: 300, increment: 3 },
  createdAt: new Date(),
};

describe("GET /api/games/[gameId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns game data when found", async () => {
    mockFindUnique.mockResolvedValue(fakeGame);

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: "g1" }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.id).toBe("g1");
    expect(body.result).toBe("1-0");
    expect(body.moves).toHaveLength(1);
  });

  it("returns 404 when game not found", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: "nonexistent" }) });
    expect(res.status).toBe(404);
  });

  it("returns 500 on database error", async () => {
    mockFindUnique.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: "g1" }) });
    expect(res.status).toBe(500);
  });
});
