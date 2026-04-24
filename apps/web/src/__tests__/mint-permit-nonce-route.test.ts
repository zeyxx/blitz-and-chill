import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(() => Promise.resolve({ limited: false })),
}));

import { GET } from "@/app/api/mint-permit/nonce/route";
import { checkRateLimit } from "@/lib/rate-limit";
import { __resetNonceStoreForTests } from "@/lib/mint-permit/nonce-store";

function makeRequest(ip = "127.0.0.1") {
  return new Request("http://localhost:3000/api/mint-permit/nonce", {
    headers: { "x-forwarded-for": ip },
  }) as any;
}

describe("GET /api/mint-permit/nonce", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetNonceStoreForTests();
    (checkRateLimit as any).mockResolvedValue({ limited: false });
  });

  it("returns 200 with { nonce, exp }", async () => {
    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.nonce).toMatch(/^[0-9a-f-]{36}$/);
    expect(typeof body.exp).toBe("number");
    expect(body.exp).toBeGreaterThan(Date.now());
  });

  it("returns 429 when ip rate-limited", async () => {
    (checkRateLimit as any).mockResolvedValue({ limited: true, retryAfter: 30 });
    const res = await GET(makeRequest());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("30");
  });

  it("each call returns a fresh nonce", async () => {
    const a = await (await GET(makeRequest())).json();
    const b = await (await GET(makeRequest())).json();
    expect(a.nonce).not.toBe(b.nonce);
  });
});
