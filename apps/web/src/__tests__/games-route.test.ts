import { describe, it, expect, vi, beforeEach } from "vitest";

const mockRequireAuth = vi.fn();
const mockFindUserGames = vi.fn();

vi.mock("@/lib/auth-guard", () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));

vi.mock("@/lib/repositories/game.repository", () => ({
  findUserGames: (...args: unknown[]) => mockFindUserGames(...args),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { GET } from "../app/api/games/route";

function makeRequest(page = "1") {
  return new Request(`http://localhost:3000/api/games?page=${page}`, {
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
  whiteId: "u1",
  blackId: "u2",
  timeControl: { base: 300, increment: 3 },
  createdAt: new Date(),
};

describe("GET /api/games", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 without auth", async () => {
    mockRequireAuth.mockResolvedValue(null);
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("returns paginated games for authenticated user", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindUserGames.mockResolvedValue({ games: [fakeGame], total: 1 });

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.games).toHaveLength(1);
    expect(body.games[0].id).toBe("g1");
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(20);
    expect(body.total).toBe(1);
    expect(body.totalPages).toBe(1);
  });

  it("returns empty list when user has no games", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindUserGames.mockResolvedValue({ games: [], total: 0 });

    const res = await GET(makeRequest());
    const body = await res.json();
    expect(body.games).toHaveLength(0);
    expect(body.total).toBe(0);
  });

  it("handles page parameter", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindUserGames.mockResolvedValue({ games: [], total: 25 });

    const res = await GET(makeRequest("2"));
    const body = await res.json();
    expect(body.page).toBe(2);
    expect(body.totalPages).toBe(2);
    expect(mockFindUserGames).toHaveBeenCalledWith("u1", 2, 20);
  });

  it("clamps invalid page to 1", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindUserGames.mockResolvedValue({ games: [], total: 0 });

    const res = await GET(makeRequest("-5"));
    const body = await res.json();
    expect(body.page).toBe(1);
    expect(mockFindUserGames).toHaveBeenCalledWith("u1", 1, 20);
  });

  it("clamps non-numeric page to 1", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindUserGames.mockResolvedValue({ games: [], total: 0 });

    const res = await GET(makeRequest("abc"));
    const body = await res.json();
    expect(body.page).toBe(1);
    expect(mockFindUserGames).toHaveBeenCalledWith("u1", 1, 20);
  });

  it("returns 500 on repository error", async () => {
    mockRequireAuth.mockResolvedValue("u1");
    mockFindUserGames.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest());
    expect(res.status).toBe(500);
  });
});
