import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCreate = vi.fn();

vi.mock("@blitzchill/db", () => ({
  prisma: {
    analyticsEvent: { create: (...args: unknown[]) => mockCreate(...args) },
  },
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: () => Promise.resolve({ limited: false }),
}));

import { POST } from "../app/api/analytics/event/route";

function makeRequest(body: unknown) {
  return new Request("http://localhost:3000/api/analytics/event", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.1" },
    body: JSON.stringify(body),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  }) as any;
}

describe("POST /api/analytics/event", () => {
  beforeEach(() => vi.clearAllMocks());

  it("accepts whitelisted event with valid sessionId", async () => {
    const res = await POST(makeRequest({
      name: "game_completed",
      sessionId: "550e8400-e29b-41d4-a716-446655440000",
      device: "desktop",
      payload: { moves: 42 },
    }));
    expect(res.status).toBe(204);
    expect(mockCreate).toHaveBeenCalledOnce();
    expect(mockCreate.mock.calls[0]![0]).toMatchObject({
      data: {
        name: "game_completed",
        device: "desktop",
        payload: { moves: 42 },
      },
    });
  });

  it("rejects unknown event names (returns 204, no insert)", async () => {
    const res = await POST(makeRequest({
      name: "user_tracked",
      sessionId: "550e8400-e29b-41d4-a716-446655440000",
    }));
    expect(res.status).toBe(204);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("rejects short sessionId", async () => {
    const res = await POST(makeRequest({ name: "game_completed", sessionId: "x" }));
    expect(res.status).toBe(204);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("drops oversized payloads", async () => {
    const huge = "x".repeat(600);
    const res = await POST(makeRequest({
      name: "game_completed",
      sessionId: "550e8400-e29b-41d4-a716-446655440000",
      payload: { huge },
    }));
    expect(res.status).toBe(204);
    expect(mockCreate).toHaveBeenCalledOnce();
    expect(mockCreate.mock.calls[0]![0].data.payload).toBeNull();
  });

  it("never stores IP or user-agent", async () => {
    const res = await POST(makeRequest({
      name: "puzzle_attempted",
      sessionId: "550e8400-e29b-41d4-a716-446655440000",
    }));
    expect(res.status).toBe(204);
    const data = mockCreate.mock.calls[0]![0].data;
    expect(data).not.toHaveProperty("ip");
    expect(data).not.toHaveProperty("userAgent");
    expect(data).not.toHaveProperty("userId");
  });

  it("only accepts mobile|desktop for device, drops other values", async () => {
    const res = await POST(makeRequest({
      name: "game_completed",
      sessionId: "550e8400-e29b-41d4-a716-446655440000",
      device: "watch",
    }));
    expect(res.status).toBe(204);
    expect(mockCreate.mock.calls[0]![0].data.device).toBeNull();
  });
});
