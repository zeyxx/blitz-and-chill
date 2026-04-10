import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetSession = vi.fn();
const mockUpdateMany = vi.fn().mockResolvedValue({ count: 0 });
const mockDelete = vi.fn().mockResolvedValue({});

vi.mock("@/lib/auth", () => ({
  auth: {
    api: { getSession: (...args: unknown[]) => mockGetSession(...args) },
  },
}));

vi.mock("@blitzchill/db", () => ({
  prisma: {
    game: { updateMany: (...args: unknown[]) => mockUpdateMany(...args) },
    user: { delete: (...args: unknown[]) => mockDelete(...args) },
    $transaction: (promises: Promise<unknown>[]) => Promise.all(promises),
  },
}));

vi.mock("next/headers", () => ({
  headers: () => Promise.resolve(new Headers()),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { DELETE } from "../app/api/account/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/account", {
    method: "DELETE",
    headers: { "x-forwarded-for": "127.0.0.1" },
  }) as any;
}

describe("DELETE /api/account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 without auth", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await DELETE(makeRequest());
    expect(res.status).toBe(401);
  });

  it("deletes account and nullifies game references", async () => {
    mockGetSession.mockResolvedValue({ user: { id: "user-123" } });
    const res = await DELETE(makeRequest());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);

    // Should nullify white and black game references
    expect(mockUpdateMany).toHaveBeenCalledTimes(2);
    expect(mockUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { whiteId: "user-123" },
        data: { whiteId: null, whiteName: "Deleted User", whiteRating: null },
      })
    );
    expect(mockUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { blackId: "user-123" },
        data: { blackId: null, blackName: "Deleted User", blackRating: null },
      })
    );

    // Should delete user
    expect(mockDelete).toHaveBeenCalledWith({ where: { id: "user-123" } });
  });
});
