import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindPublicGame = vi.fn();

vi.mock("@/lib/repositories/game.repository", () => ({
  findPublicGame: (...args: unknown[]) => mockFindPublicGame(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/games/[gameId]/route";

// Valid 8-char base64url game ID (matches GAME_ID_RE built from shared GAME_ID_LENGTH)
const VALID_GAME_ID = "AbCd1234";

function makeRequest(gameId = VALID_GAME_ID) {
  return new Request(`http://localhost:3000/api/games/${gameId}`, {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

const fakeCompletedGame = {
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

const fakeAbandonedGame = { ...fakeCompletedGame, result: null, endReason: "abandoned" };

describe("GET /api/games/[gameId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns completed game data", async () => {
    mockFindPublicGame.mockResolvedValue(fakeCompletedGame);

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.id).toBe(VALID_GAME_ID);
    expect(body.result).toBe("1-0");
    expect(body.moves).toHaveLength(1);
  });

  it("returns abandoned game data", async () => {
    mockFindPublicGame.mockResolvedValue(fakeAbandonedGame);

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(200);
  });

  it("returns 404 when game not found", async () => {
    mockFindPublicGame.mockResolvedValue(null);

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(404);
  });

  it("returns 404 for invalid game ID format — no repository hit", async () => {
    const res = await GET(makeRequest("bad"), { params: Promise.resolve({ gameId: "bad" }) });
    expect(res.status).toBe(404);
    expect(mockFindPublicGame).not.toHaveBeenCalled();
  });

  it("returns 500 on repository error", async () => {
    mockFindPublicGame.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest(), { params: Promise.resolve({ gameId: VALID_GAME_ID }) });
    expect(res.status).toBe(500);
  });
});
