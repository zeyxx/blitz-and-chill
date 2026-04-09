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

// Valid 8-char base64url game ID (matches GAME_ID_RE in route)
const VALID_GAME_ID = "AbCd1234";

function makeRequest(gameId = VALID_GAME_ID) {
  return new Request(`http://localhost:3000/api/games/${gameId}`, {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

const fakeGame = {
  id: VALID_GAME_ID,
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

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.id).toBe(VALID_GAME_ID);
    expect(body.result).toBe("1-0");
    expect(body.moves).toHaveLength(1);
  });

  it("returns 404 when game not found", async () => {
    mockFindUnique.mockResolvedValue(null);

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(404);
  });

  it("returns 404 for invalid game ID format", async () => {
    const res = await GET(makeRequest("bad"), { params: Promise.resolve({ gameId: "bad" }) });
    expect(res.status).toBe(404);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("returns 500 on database error", async () => {
    mockFindUnique.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(500);
  });
});
