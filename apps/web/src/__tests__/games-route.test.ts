import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetSession = vi.fn();
const mockFindMany = vi.fn();
const mockCount = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: {
    api: { getSession: (...args: unknown[]) => mockGetSession(...args) },
  },
}));

vi.mock("@blitzchill/db", () => ({
  prisma: {
    game: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      count: (...args: unknown[]) => mockCount(...args),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: () => Promise.resolve(new Headers()),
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
    mockGetSession.mockResolvedValue(null);
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("returns paginated games for authenticated user", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindMany.mockResolvedValue([fakeGame]);
    mockCount.mockResolvedValue(1);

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
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await GET(makeRequest());
    const body = await res.json();
    expect(body.games).toHaveLength(0);
    expect(body.total).toBe(0);
  });

  it("handles page parameter", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(25);

    const res = await GET(makeRequest("2"));
    const body = await res.json();
    expect(body.page).toBe(2);
    expect(body.totalPages).toBe(2);

    // Verify skip was called with correct offset
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 20 })
    );
  });

  it("clamps invalid page to 1", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await GET(makeRequest("-5"));
    const body = await res.json();
    expect(body.page).toBe(1);
  });

  it("clamps non-numeric page to 1", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await GET(makeRequest("abc"));
    const body = await res.json();
    expect(body.page).toBe(1);
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 20 })
    );
  });

  it("returns 500 on database error", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "u1" } });
    mockFindMany.mockRejectedValue(new Error("DB down"));

    const res = await GET(makeRequest());
    expect(res.status).toBe(500);
  });
});
