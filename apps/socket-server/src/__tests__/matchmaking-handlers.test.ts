import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { TimeControl, PlayerInfo } from "@blitzchill/shared";
import { registerMatchmakingHandlers } from "../handlers/matchmaking-handlers.js";
import { GameManager } from "../game/GameManager.js";
import { MatchmakingQueue } from "../matchmaking/MatchmakingQueue.js";
import { RateLimiter } from "../middleware/rate-limiter.js";

const BLITZ_TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

function createMockSocket(id = "socket-1") {
  const handlers = new Map<string, Function>();
  return {
    id,
    data: {} as Record<string, unknown>,
    on: vi.fn((event: string, handler: Function) => { handlers.set(event, handler); }),
    emit: vi.fn(),
    join: vi.fn(),
    trigger: (event: string, ...args: unknown[]) => { return handlers.get(event)?.(...args); },
  };
}

function createMockIO() {
  const toEmit = vi.fn();
  return {
    to: vi.fn(() => ({ emit: toEmit })),
    _toEmit: toEmit,
  };
}

describe("registerMatchmakingHandlers", () => {
  let manager: GameManager;
  let queue: MatchmakingQueue;
  let rateLimiter: RateLimiter;
  let io: ReturnType<typeof createMockIO>;
  let socket: ReturnType<typeof createMockSocket>;

  beforeEach(() => {
    vi.useFakeTimers();
    manager = new GameManager();
    queue = new MatchmakingQueue();
    rateLimiter = new RateLimiter();
    io = createMockIO();
    socket = createMockSocket("socket-1");

    registerMatchmakingHandlers(io as any, socket as any, manager, queue, rateLimiter);
  });

  afterEach(() => {
    queue.destroy();
    manager.destroy();
    rateLimiter.destroy();
    vi.useRealTimers();
  });

  // --- matchmaking:join ---

  it("emits matchmaking:queued when no opponent available", async () => {
    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC });

    expect(socket.emit).toHaveBeenCalledWith("matchmaking:queued", { position: 1 });
    expect(queue.isInQueue("socket-1")).toBe(true);
  });

  it("does not emit queued when immediately matched (position=0)", async () => {
    // Pre-queue another player directly
    queue.join("socket-0", {
      id: "socket-0", username: "Guest-0000", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false,
    }, BLITZ_TC);

    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC });

    // Should NOT emit matchmaking:queued (position was 0)
    expect(socket.emit).not.toHaveBeenCalledWith("matchmaking:queued", expect.anything());
  });

  it("emits matchmaking:cancelled with invalid_data on bad time control", async () => {
    await socket.trigger("matchmaking:join", { timeControl: { base: -1 } });

    expect(socket.emit).toHaveBeenCalledWith("matchmaking:cancelled", { reason: "invalid_data" });
    expect(queue.isInQueue("socket-1")).toBe(false);
  });

  it("emits matchmaking:cancelled when in an active game", async () => {
    const p1: PlayerInfo = { id: "p1", username: "P1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false };
    const p2: PlayerInfo = { id: "p2", username: "P2", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false };
    const room = manager.createGame({ mode: "online", timeControl: BLITZ_TC, stake: 0 });
    room.addPlayer("socket-1", p1);
    room.addPlayer("other-socket", p2); // starts the game (status: active)
    manager.associateSocket("socket-1", room.id);

    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC });

    expect(socket.emit).toHaveBeenCalledWith("matchmaking:cancelled", { reason: "already_in_game" });
  });

  it("allows queue and dissociates when game is completed (stale association)", async () => {
    const p1: PlayerInfo = { id: "p1", username: "P1", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false };
    const p2: PlayerInfo = { id: "p2", username: "P2", rating: 1500, ratingDeviation: 350, volatility: 0.06, isAuthenticated: false };
    const room = manager.createGame({ mode: "online", timeControl: BLITZ_TC, stake: 0 });
    room.addPlayer("socket-1", p1);
    room.addPlayer("other-socket", p2); // starts game
    manager.associateSocket("socket-1", room.id);
    room.resign("socket-1"); // ends game → status: completed

    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC });

    expect(socket.emit).not.toHaveBeenCalledWith("matchmaking:cancelled", { reason: "already_in_game" });
    expect(queue.isInQueue("socket-1")).toBe(true);
  });

  it("rate limits matchmaking:join", async () => {
    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC }); // 1st — allowed
    queue.leave("socket-1"); // leave so we can rejoin
    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC }); // 2nd — allowed
    queue.leave("socket-1");
    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC }); // 3rd — rate limited

    expect(socket.emit).toHaveBeenCalledWith("matchmaking:cancelled", { reason: "rate_limited" });
  });

  // --- matchmaking:leave ---

  it("emits matchmaking:cancelled on leave", async () => {
    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC });
    socket.trigger("matchmaking:leave");

    expect(socket.emit).toHaveBeenCalledWith("matchmaking:cancelled", { reason: "user_cancelled" });
    expect(queue.isInQueue("socket-1")).toBe(false);
  });

  it("leave on non-queued socket does not emit cancelled", () => {
    socket.trigger("matchmaking:leave");

    expect(socket.emit).not.toHaveBeenCalledWith("matchmaking:cancelled", expect.anything());
  });

  // --- disconnect ---

  it("removes from queue on disconnect", async () => {
    await socket.trigger("matchmaking:join", { timeControl: BLITZ_TC });
    expect(queue.isInQueue("socket-1")).toBe(true);

    socket.trigger("disconnect");
    expect(queue.isInQueue("socket-1")).toBe(false);
  });
});
