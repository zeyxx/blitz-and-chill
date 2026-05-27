import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUserFindUnique = vi.fn();
const mockCheckRateLimit = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
  },
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: (...args: unknown[]) => mockCheckRateLimit(...args),
}));

import { GET } from "../app/api/invite/[userId]/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/invite/u1", {
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

describe("GET /api/invite/[userId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckRateLimit.mockResolvedValue({ limited: false });
  });

  it("returns user name and image", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u1",
      name: "Alice",
      image: "https://example.com/alice.jpg",
    });

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.name).toBe("Alice");
    expect(body.image).toBe("https://example.com/alice.jpg");
  });

  it("returns null image when user has no image", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u1",
      name: "Bob",
      image: null,
    });

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.name).toBe("Bob");
    expect(body.image).toBeNull();
  });

  it("returns 404 when user not found", async () => {
    mockUserFindUnique.mockResolvedValue(null);

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "nonexistent" }) });
    expect(res.status).toBe(404);

    const body = await res.json();
    expect(body.error).toBe("User not found");
  });

  it("does not include email or other sensitive fields", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "u1",
      name: "Charlie",
      image: "https://example.com/charlie.jpg",
      email: "charlie@example.com",  // Should not be included in response
    });

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    const body = await res.json();
    expect(body.email).toBeUndefined();
    expect(body.id).toBeUndefined();
    // Only name and image are returned
    expect(Object.keys(body).sort()).toEqual(["image", "name"]);
  });

  it("returns 429 when rate-limited", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({
      limited: true,
      retryAfter: 60,
    });

    const res = await GET(makeRequest(), { params: Promise.resolve({ userId: "u1" }) });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
  });
});
