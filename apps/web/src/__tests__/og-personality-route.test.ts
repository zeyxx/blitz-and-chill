import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/og", () => ({
  ImageResponse: class {
    body: ReadableStream;
    status: number;
    headers: Headers;
    element: unknown;
    options: { width?: number; height?: number; headers?: Record<string, string> };
    constructor(
      element: unknown,
      options: {
        width?: number;
        height?: number;
        headers?: Record<string, string>;
      } = {}
    ) {
      this.element = element;
      this.options = options;
      this.status = 200;
      this.headers = new Headers({
        "content-type": "image/png",
        ...(options.headers ?? {}),
      });
      this.body = new ReadableStream();
    }
  },
}));

const findUserGamesForPersonalityMock = vi.fn();
vi.mock("@/lib/repositories/game.repository", () => ({
  findUserGamesForPersonality: (...args: unknown[]) =>
    findUserGamesForPersonalityMock(...args),
}));

import { GET } from "../app/api/og/personality/[userId]/route";

function makeRequest() {
  return new Request("http://localhost:3000/api/og/personality/user_abc");
}

function makeParams(userId: string) {
  return { params: Promise.resolve({ userId }) };
}

function renderToString(element: unknown): string {
  // Walk React element tree and collect text children.
  // If element has a function type, invoke it to get its rendered subtree.
  if (element === null || element === undefined || typeof element === "boolean") {
    return "";
  }
  if (typeof element === "string" || typeof element === "number") {
    return String(element);
  }
  if (Array.isArray(element)) {
    return element.map(renderToString).join(" ");
  }
  if (typeof element !== "object") return "";

  const el = element as {
    type?: unknown;
    props?: { children?: unknown; [k: string]: unknown };
  };

  if (typeof el.type === "function") {
    const Component = el.type as (props: unknown) => unknown;
    return renderToString(Component(el.props ?? {}));
  }

  const children = el.props?.children;
  return renderToString(children);
}

describe("GET /api/og/personality/[userId]", () => {
  beforeEach(() => {
    findUserGamesForPersonalityMock.mockReset();
  });

  it("returns 200 with image/png content-type", async () => {
    findUserGamesForPersonalityMock.mockResolvedValue([]);
    const response = await GET(makeRequest() as never, makeParams("user_abc"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
  });

  it("returns 1200x630 dimensions", async () => {
    findUserGamesForPersonalityMock.mockResolvedValue([]);
    const response = (await GET(
      makeRequest() as never,
      makeParams("user_abc")
    )) as unknown as { options: { width?: number; height?: number } };
    expect(response.options.width).toBe(1200);
    expect(response.options.height).toBe(630);
  });

  it("renders the fallback card when user has no games", async () => {
    findUserGamesForPersonalityMock.mockResolvedValue([]);
    const response = (await GET(
      makeRequest() as never,
      makeParams("user_new")
    )) as unknown as { element: unknown };
    const rendered = renderToString(response.element);
    expect(rendered).toContain("Blitz");
    expect(rendered).toContain("Joue quelques parties");
  });

  it("renders the personality card when user has games", async () => {
    findUserGamesForPersonalityMock.mockResolvedValue([
      {
        result: "1-0",
        endReason: "checkmate",
        whiteId: "user_player",
        blackId: "opp",
        moves: Array.from({ length: 40 }, (_, i) => ({
          san: i % 2 === 0 ? "e4" : "e5",
          timeMs: 10000,
        })),
      },
      {
        result: "0-1",
        endReason: "resign",
        whiteId: "user_player",
        blackId: "opp",
        moves: Array.from({ length: 30 }, (_, i) => ({
          san: i % 2 === 0 ? "e4" : "e5",
          timeMs: 10000,
        })),
      },
    ]);

    const response = (await GET(
      makeRequest() as never,
      makeParams("user_player")
    )) as unknown as { element: unknown };
    const rendered = renderToString(response.element);
    // Card must include an archetype name (all French 'Le'/'L' prefixes)
    expect(rendered).toMatch(/Le |L'/);
    // Card must include the signature logotype
    expect(rendered).toContain("blitz");
    expect(rendered).toContain("chill");
  });

  it("includes a confidence phrase referencing games count without percentage", async () => {
    findUserGamesForPersonalityMock.mockResolvedValue([
      {
        result: "1-0",
        endReason: "checkmate",
        whiteId: "user_player",
        blackId: "opp",
        moves: Array.from({ length: 40 }, (_, i) => ({
          san: i % 2 === 0 ? "e4" : "e5",
          timeMs: 10000,
        })),
      },
    ]);

    const response = (await GET(
      makeRequest() as never,
      makeParams("user_player")
    )) as unknown as { element: unknown };
    const rendered = renderToString(response.element);
    const confidenceMatch = rendered.match(
      /(Esquisse|Révélé|Affirmé) sur \d+ partie[^.]*\./
    );
    expect(confidenceMatch).not.toBeNull();
    expect(confidenceMatch![0]).not.toContain("%");
  });

  it("falls back gracefully when the DB call throws", async () => {
    findUserGamesForPersonalityMock.mockRejectedValue(new Error("db down"));
    const response = (await GET(
      makeRequest() as never,
      makeParams("user_err")
    )) as unknown as { status: number; element: unknown };
    expect(response.status).toBe(200);
    const rendered = renderToString(response.element);
    expect(rendered).toContain("Joue quelques parties");
  });

  it("sets a short cache-control header", async () => {
    findUserGamesForPersonalityMock.mockResolvedValue([]);
    const response = await GET(makeRequest() as never, makeParams("user_abc"));
    const cc = response.headers.get("cache-control");
    expect(cc).toBeTruthy();
    expect(cc).toContain("max-age=300");
  });
});
