import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import type { TimeControl, MoveData } from "@blitzchill/shared";
import { registerGameHandlers } from "../handlers/game-handlers.js";
import { GameManager } from "../game/GameManager.js";
import { RateLimiter } from "../middleware/rate-limiter.js";

// We can't easily test the full Socket.IO handler registration without
// a real socket server, but we CAN import and test the validation helpers
// by extracting them. Instead, we test the GameRoom + GameManager integration
// patterns that the handlers rely on, and validate input shapes.

// --- Input validation tests (mirrors the validators in game-handlers.ts) ---

const squareRe = /^[a-h][1-8]$/;

function isValidTimeControl(tc: unknown): tc is TimeControl {
  if (!tc || typeof tc !== "object") return false;
  const t = tc as Record<string, unknown>;
  return (
    typeof t.base === "number" &&
    t.base > 0 &&
    t.base <= 10800 &&
    typeof t.increment === "number" &&
    t.increment >= 0 &&
    t.increment <= 180 &&
    typeof t.label === "string" &&
    typeof t.preset === "string"
  );
}

function isValidMoveData(data: unknown): data is MoveData {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.from !== "string" || typeof d.to !== "string") return false;
  if (!squareRe.test(d.from) || !squareRe.test(d.to)) return false;
  if (d.promotion !== undefined && !["q", "r", "b", "n"].includes(d.promotion as string)) return false;
  return true;
}

function isValidGameId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 32;
}

describe("Input validation helpers", () => {
  describe("isValidTimeControl", () => {
    it("accepts valid time control", () => {
      expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3", preset: "blitz" })).toBe(true);
    });

    it("accepts bullet", () => {
      expect(isValidTimeControl({ base: 60, increment: 0, label: "1+0", preset: "bullet" })).toBe(true);
    });

    it("rejects null", () => {
      expect(isValidTimeControl(null)).toBe(false);
    });

    it("rejects undefined", () => {
      expect(isValidTimeControl(undefined)).toBe(false);
    });

    it("rejects empty object", () => {
      expect(isValidTimeControl({})).toBe(false);
    });

    it("rejects missing base", () => {
      expect(isValidTimeControl({ increment: 3, label: "5+3", preset: "blitz" })).toBe(false);
    });

    it("rejects negative base", () => {
      expect(isValidTimeControl({ base: -1, increment: 0, label: "x", preset: "bullet" })).toBe(false);
    });

    it("rejects zero base", () => {
      expect(isValidTimeControl({ base: 0, increment: 0, label: "x", preset: "bullet" })).toBe(false);
    });

    it("rejects base over 3 hours", () => {
      expect(isValidTimeControl({ base: 10801, increment: 0, label: "x", preset: "classical" })).toBe(false);
    });

    it("rejects negative increment", () => {
      expect(isValidTimeControl({ base: 300, increment: -1, label: "x", preset: "blitz" })).toBe(false);
    });

    it("rejects increment over 3 minutes", () => {
      expect(isValidTimeControl({ base: 300, increment: 181, label: "x", preset: "blitz" })).toBe(false);
    });

    it("rejects string base", () => {
      expect(isValidTimeControl({ base: "300", increment: 3, label: "5+3", preset: "blitz" })).toBe(false);
    });

    it("rejects missing label", () => {
      expect(isValidTimeControl({ base: 300, increment: 3, preset: "blitz" })).toBe(false);
    });

    it("rejects missing preset", () => {
      expect(isValidTimeControl({ base: 300, increment: 3, label: "5+3" })).toBe(false);
    });
  });

  describe("isValidMoveData", () => {
    it("accepts valid move", () => {
      expect(isValidMoveData({ from: "e2", to: "e4" })).toBe(true);
    });

    it("accepts move with promotion", () => {
      expect(isValidMoveData({ from: "e7", to: "e8", promotion: "q" })).toBe(true);
    });

    it("accepts all promotion pieces", () => {
      for (const p of ["q", "r", "b", "n"]) {
        expect(isValidMoveData({ from: "a7", to: "a8", promotion: p })).toBe(true);
      }
    });

    it("rejects null", () => {
      expect(isValidMoveData(null)).toBe(false);
    });

    it("rejects undefined", () => {
      expect(isValidMoveData(undefined)).toBe(false);
    });

    it("rejects empty object", () => {
      expect(isValidMoveData({})).toBe(false);
    });

    it("rejects invalid from square", () => {
      expect(isValidMoveData({ from: "z9", to: "e4" })).toBe(false);
    });

    it("rejects invalid to square", () => {
      expect(isValidMoveData({ from: "e2", to: "e9" })).toBe(false);
    });

    it("rejects numeric from", () => {
      expect(isValidMoveData({ from: 42, to: "e4" })).toBe(false);
    });

    it("rejects empty string squares", () => {
      expect(isValidMoveData({ from: "", to: "e4" })).toBe(false);
    });

    it("rejects long string squares", () => {
      expect(isValidMoveData({ from: "e22", to: "e4" })).toBe(false);
    });

    it("rejects invalid promotion piece", () => {
      expect(isValidMoveData({ from: "e7", to: "e8", promotion: "k" })).toBe(false);
    });

    it("rejects uppercase squares", () => {
      expect(isValidMoveData({ from: "E2", to: "E4" })).toBe(false);
    });
  });

  describe("isValidGameId", () => {
    it("accepts valid game ID", () => {
      expect(isValidGameId("abc12345")).toBe(true);
    });

    it("rejects empty string", () => {
      expect(isValidGameId("")).toBe(false);
    });

    it("rejects null", () => {
      expect(isValidGameId(null)).toBe(false);
    });

    it("rejects undefined", () => {
      expect(isValidGameId(undefined)).toBe(false);
    });

    it("rejects number", () => {
      expect(isValidGameId(42)).toBe(false);
    });

    it("rejects too-long string", () => {
      expect(isValidGameId("a".repeat(33))).toBe(false);
    });

    it("accepts max length string", () => {
      expect(isValidGameId("a".repeat(32))).toBe(true);
    });
  });
});

// ============================================================
// Integration tests for registerGameHandlers
// ============================================================

const VALID_TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

/** Mock socket with event handler registry */
function createMockSocket(id = "socket-1") {
  const handlers = new Map<string, Function>();
  return {
    id,
    data: {} as Record<string, unknown>,
    on: vi.fn((event: string, handler: Function) => { handlers.set(event, handler); }),
    emit: vi.fn(),
    join: vi.fn(),
    /** Helper to simulate client emitting an event */
    trigger: (event: string, ...args: unknown[]) => { return handlers.get(event)?.(...args); },
  };
}

/** Mock io (server) */
function createMockIO() {
  const toEmit = vi.fn();
  return {
    to: vi.fn(() => ({ emit: toEmit })),
    _toEmit: toEmit,
  };
}

describe("registerGameHandlers integration", () => {
  let manager: GameManager;
  let rateLimiter: RateLimiter;
  let io: ReturnType<typeof createMockIO>;
  let socket: ReturnType<typeof createMockSocket>;

  beforeEach(() => {
    manager = new GameManager();
    rateLimiter = new RateLimiter();
    io = createMockIO();
    socket = createMockSocket("socket-1");

    registerGameHandlers(io as any, socket as any, manager, rateLimiter);
  });

  afterEach(() => {
    manager.destroy();
    rateLimiter.destroy();
  });

  // --- game:create ---

  it("game:create — creates a game, returns gameId via ack, socket joins room", async () => {
    const ack = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ack);

    expect(ack).toHaveBeenCalledTimes(1);
    const { gameId } = ack.mock.calls[0][0];
    expect(typeof gameId).toBe("string");
    expect(gameId.length).toBeGreaterThan(0);

    // Socket should have joined the room
    expect(socket.join).toHaveBeenCalledWith(gameId);

    // Manager should know about the game
    const room = manager.getGame(gameId);
    expect(room).toBeDefined();
    expect(room!.status).toBe("waiting");

    // Manager should associate the socket
    expect(manager.getGameForSocket("socket-1")).toBe(room);
  });

  it("game:create rate limited — ack returns empty gameId, error emitted", async () => {
    // Exhaust the rate limit for game:create (max: 2 in 10s)
    const ack1 = vi.fn();
    const ack2 = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ack1);
    await socket.trigger("game:create", { timeControl: VALID_TC }, ack2);

    // Third call should be rate limited
    const ack3 = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ack3);

    expect(ack3).toHaveBeenCalledWith({ gameId: "" });
    expect(socket.emit).toHaveBeenCalledWith("game:error", {
      code: "rate_limited",
      message: "Too many requests, slow down",
    });
  });

  it("game:create invalid data — error emitted, ack returns empty gameId", async () => {
    const ack = vi.fn();
    // Missing label and preset
    await socket.trigger("game:create", { timeControl: { base: 300, increment: 3 } }, ack);

    expect(ack).toHaveBeenCalledWith({ gameId: "" });
    expect(socket.emit).toHaveBeenCalledWith("game:error", {
      code: "invalid_data",
      message: "Invalid time control",
    });
  });

  it("game:create blocks creating a second active game from the same socket", async () => {
    const ack1 = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ack1);
    const firstGameId = ack1.mock.calls[0][0].gameId;

    const ack2 = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ack2);

    expect(ack2).toHaveBeenCalledWith({ gameId: "" });
    expect(socket.emit).toHaveBeenCalledWith("game:error", {
      code: "already_in_game",
      message: "Leave your current game before creating another",
    });
    expect(manager.getGame(firstGameId)).toBeDefined();
  });

  // --- game:join ---

  it("game:join — joins existing game, ack returns game state", async () => {
    // First, create a game with socket-1
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    // Second socket joins the game
    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);

    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    expect(ackJoin).toHaveBeenCalledTimes(1);
    const state = ackJoin.mock.calls[0][0];
    expect(state).not.toBeNull();
    expect(state.gameId).toBe(gameId);
    expect(state.status).toBe("active"); // Both players joined → active
    expect(state.white).not.toBeNull();
    expect(state.black).not.toBeNull();

    // Socket2 should have joined the room
    expect(socket2.join).toHaveBeenCalledWith(gameId);

    // io.to should have broadcast game:state (game just started)
    expect(io.to).toHaveBeenCalledWith(gameId);
    expect(io._toEmit).toHaveBeenCalledWith("game:state", expect.objectContaining({ gameId }));
  });

  it("game:join non-existent game — ack returns null", async () => {
    const ack = vi.fn();
    await socket.trigger("game:join", { gameId: "nonexistent" }, ack);

    expect(ack).toHaveBeenCalledWith(null);
  });

  it("game:join blocks joining a different active game while already associated", async () => {
    const ackCreate1 = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate1);

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackCreate2 = vi.fn();
    await socket2.trigger("game:create", { timeControl: VALID_TC }, ackCreate2);
    const secondGameId = ackCreate2.mock.calls[0][0].gameId;

    const ackJoin = vi.fn();
    await socket.trigger("game:join", { gameId: secondGameId }, ackJoin);

    expect(ackJoin).toHaveBeenCalledWith(null);
    expect(socket.emit).toHaveBeenCalledWith("game:error", {
      code: "already_in_game",
      message: "Leave your current game before joining another",
    });
  });

  // --- game:move ---

  it("game:move — makes a valid move, ack returns valid result", async () => {
    // Set up a full game (create + join with two sockets)
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    // White (socket-1) makes a move
    const ackMove = vi.fn();
    socket.trigger("game:move", { from: "e2", to: "e4" }, ackMove);

    expect(ackMove).toHaveBeenCalledTimes(1);
    const result = ackMove.mock.calls[0][0];
    expect(result.valid).toBe(true);
    expect(result.san).toBe("e4");
    expect(result.fen).toBeDefined();
    expect(result.clock).toBeDefined();
  });

  it("game:move rate limited — ack returns error", async () => {
    // Set up a full game
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    // Exhaust the rate limit for game:move (max: 5 in 1s)
    for (let i = 0; i < 5; i++) {
      rateLimiter.check("socket-1", "game:move");
    }

    const ackMove = vi.fn();
    socket.trigger("game:move", { from: "e2", to: "e4" }, ackMove);

    expect(ackMove).toHaveBeenCalledWith({ valid: false, error: "invalid_data" });
    expect(socket.emit).toHaveBeenCalledWith("game:error", {
      code: "rate_limited",
      message: "Too many requests, slow down",
    });
  });

  it("game:move invalid data — ack returns error", async () => {
    // Set up a full game
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    // Send bad move data
    const ackMove = vi.fn();
    socket.trigger("game:move", { from: "z9", to: "z1" }, ackMove);

    expect(ackMove).toHaveBeenCalledWith({ valid: false, error: "invalid_data" });
  });

  // --- game:resign ---

  it("game:resign — calls room.resign", async () => {
    // Set up a full game
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    const room = manager.getGame(gameId)!;
    expect(room.status).toBe("active");

    // White resigns
    socket.trigger("game:resign");

    expect(room.status).toBe("completed");
    expect(room.getState().result).toBe("black_win");
    expect(room.getState().endReason).toBe("resignation");
  });

  // --- game:draw:offer ---

  it("game:draw:offer — calls room.offerDraw", async () => {
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    const room = manager.getGame(gameId)!;

    // White offers draw
    socket.trigger("game:draw:offer");

    expect(room.getState().drawOfferFrom).toBe("w");
    // wireRoomEvents should have emitted via io.to
    expect(io.to).toHaveBeenCalledWith(gameId);
    expect(io._toEmit).toHaveBeenCalledWith("game:draw:offered", { from: "w" });
  });

  // --- game:draw:accept ---

  it("game:draw:accept — calls room.acceptDraw", async () => {
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    const room = manager.getGame(gameId)!;

    // White offers draw, black accepts
    socket.trigger("game:draw:offer");
    socket2.trigger("game:draw:accept");

    expect(room.status).toBe("completed");
    expect(room.getState().result).toBe("draw");
    expect(room.getState().endReason).toBe("draw_agreement");
  });

  // --- game:draw:decline ---

  it("game:draw:decline — calls room.declineDraw", async () => {
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    const room = manager.getGame(gameId)!;

    // White offers draw, black declines
    socket.trigger("game:draw:offer");
    expect(room.getState().drawOfferFrom).toBe("w");

    socket2.trigger("game:draw:decline");
    expect(room.getState().drawOfferFrom).toBeNull();

    // wireRoomEvents should have emitted game:draw:declined
    expect(io._toEmit).toHaveBeenCalledWith("game:draw:declined");
  });

  // --- disconnect ---

  it("disconnect — calls room.handleDisconnect, rateLimiter.removeSocket, manager.dissociateSocket", async () => {
    const ackCreate = vi.fn();
    await socket.trigger("game:create", { timeControl: VALID_TC }, ackCreate);
    const { gameId } = ackCreate.mock.calls[0][0];

    const socket2 = createMockSocket("socket-2");
    registerGameHandlers(io as any, socket2 as any, manager, rateLimiter);
    const ackJoin = vi.fn();
    await socket2.trigger("game:join", { gameId }, ackJoin);

    const room = manager.getGame(gameId)!;
    expect(room.status).toBe("active");

    // Spy on room and dependencies
    const handleDisconnectSpy = vi.spyOn(room, "handleDisconnect");
    const removeSocketSpy = vi.spyOn(rateLimiter, "removeSocket");
    const dissociateSocketSpy = vi.spyOn(manager, "dissociateSocket");

    // White disconnects
    socket.trigger("disconnect");

    expect(handleDisconnectSpy).toHaveBeenCalledWith("socket-1");
    expect(removeSocketSpy).toHaveBeenCalledWith("socket-1");
    expect(dissociateSocketSpy).toHaveBeenCalledWith("socket-1");

    // Manager should no longer associate socket-1 to a game
    expect(manager.getGameForSocket("socket-1")).toBeUndefined();

    // wireRoomEvents should have emitted game:opponent:disconnected
    expect(io.to).toHaveBeenCalledWith(gameId);
    expect(io._toEmit).toHaveBeenCalledWith("game:opponent:disconnected", expect.objectContaining({ gracePeriodMs: expect.any(Number) }));
  });
});
