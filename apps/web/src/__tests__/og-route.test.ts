import { describe, it, expect, vi } from "vitest";

vi.mock("next/og", () => ({
  ImageResponse: class {
    body: ReadableStream;
    status: number;
    headers: Headers;
    constructor(_element: unknown, options?: { width?: number; height?: number; headers?: Record<string, string> }) {
      this.status = 200;
      this.headers = new Headers({
        "content-type": "image/png",
        ...(options?.headers ?? {}),
      });
      this.body = new ReadableStream();
    }
  },
}));

import { GET } from "../app/api/og/route";

describe("GET /api/og", () => {
  it("returns 200 with image/png content type", async () => {
    const request = new Request("http://localhost:3000/api/og");
    const response = await GET(request as any);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
  });
});
