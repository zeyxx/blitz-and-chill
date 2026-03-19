import { describe, it, expect, vi, beforeEach } from "vitest";
import { authMiddleware } from "../middleware/auth-middleware";

// Mock prisma
vi.mock("@blitzchill/db", () => ({
  prisma: {
    session: {
      findUnique: vi.fn(),
    },
  },
}));

import { prisma } from "@blitzchill/db";
const mockFindUnique = prisma.session.findUnique as ReturnType<typeof vi.fn>;

function createMockSocket(cookieHeader?: string) {
  return {
    id: "test-socket-id",
    handshake: {
      headers: {
        cookie: cookieHeader ?? "",
      },
      auth: {},
    },
    data: {} as Record<string, unknown>,
  };
}

describe("authMiddleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows anonymous connection when no session cookie is present", async () => {
    const socket = createMockSocket("");
    const next = vi.fn();

    await authMiddleware(socket as any, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.userId).toBeNull();
    expect(socket.data.username).toBeNull();
  });

  it("authenticates user when valid session cookie is present", async () => {
    const socket = createMockSocket("better-auth.session_token=valid-token-123; other=abc");
    const next = vi.fn();

    mockFindUnique.mockResolvedValue({
      token: "valid-token-123",
      expiresAt: new Date(Date.now() + 86400000),
      user: { id: "user-1", name: "Alice" },
    });

    await authMiddleware(socket as any, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.userId).toBe("user-1");
    expect(socket.data.username).toBe("Alice");
  });

  it("treats expired session as anonymous (not error)", async () => {
    const socket = createMockSocket("better-auth.session_token=expired-token");
    const next = vi.fn();

    mockFindUnique.mockResolvedValue({
      token: "expired-token",
      expiresAt: new Date(Date.now() - 1000),
      user: { id: "user-1", name: "Alice" },
    });

    await authMiddleware(socket as any, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.userId).toBeNull();
  });

  it("treats unknown token as anonymous (not error)", async () => {
    const socket = createMockSocket("better-auth.session_token=unknown-token");
    const next = vi.fn();

    mockFindUnique.mockResolvedValue(null);

    await authMiddleware(socket as any, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.userId).toBeNull();
  });

  it("REJECTS connection on database error (not anonymous fallback)", async () => {
    const socket = createMockSocket("better-auth.session_token=any-token");
    const next = vi.fn();

    mockFindUnique.mockRejectedValue(new Error("ECONNREFUSED"));

    await authMiddleware(socket as any, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(next.mock.calls[0][0].message).toContain("auth_unavailable");
  });

  it("allows anonymous when cookie exists but has no session token", async () => {
    const socket = createMockSocket("theme=dark; lang=fr");
    const next = vi.fn();

    await authMiddleware(socket as any, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.userId).toBeNull();
  });
});
