import { describe, it, expect, vi, beforeEach } from "vitest";
import { wireRoomEvents } from "../utils/room-events";
import { GameRoom } from "../game/GameRoom";
import { log } from "../utils/logger";
import type { TimeControl } from "@blitzchill/shared";

vi.mock("../services/persistence", () => ({
  archiveGame: vi.fn(() => Promise.resolve()),
  updateRatings: vi.fn(() => Promise.resolve()),
}));

vi.mock("../utils/logger", () => ({
  log: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

const TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

function createMockIo() {
  const emitted: Array<{ event: string; args: unknown[] }> = [];
  return {
    emitted,
    to: vi.fn(() => ({
      emit: vi.fn((...args: unknown[]) => {
        emitted.push({ event: args[0] as string, args: args.slice(1) });
      }),
    })),
  };
}

describe("wireRoomEvents", () => {
  let room: GameRoom;
  let mockIo: ReturnType<typeof createMockIo>;

  beforeEach(() => {
    room = new GameRoom("test-room", { mode: "online", timeControl: TC, stake: 0 });
    mockIo = createMockIo();
    wireRoomEvents(mockIo as any, room);
  });

  it("wires onMove callback", () => {
    expect(room.onMove).toBeDefined();
  });

  it("wires onGameOver callback", () => {
    expect(room.onGameOver).toBeDefined();
  });

  it("wires onDrawOffered callback", () => {
    expect(room.onDrawOffered).toBeDefined();
  });

  it("wires onDrawDeclined callback", () => {
    expect(room.onDrawDeclined).toBeDefined();
  });

  it("wires onClockSync callback", () => {
    expect(room.onClockSync).toBeDefined();
  });

  it("wires onDisconnect callback", () => {
    expect(room.onDisconnect).toBeDefined();
  });

  it("wires onReconnect callback", () => {
    expect(room.onReconnect).toBeDefined();
  });

  it("wires onSpectators callback", () => {
    expect(room.onSpectators).toBeDefined();
  });

  it("onMove emits game:moved to room", () => {
    const move = { moveNumber: 1, san: "e4", from: "e2", to: "e4", fen: "x", timeSpentMs: 0, timestamp: 0 };
    const clock = { whiteMs: 300000, blackMs: 300000, activeColor: "b" as const, lastSyncAt: 0 };
    room.onMove!(move, "fen", "b", clock);

    expect(mockIo.to).toHaveBeenCalledWith("test-room");
    expect(mockIo.emitted[0]!.event).toBe("game:moved");
  });

  it("onGameOver emits game:over with rating changes", () => {
    // Add players so rating computation works
    room.addPlayer("s1", { id: "s1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });
    room.addPlayer("s2", { id: "s2", username: "B", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });

    room.onGameOver!("white_win", "checkmate");

    const overEvent = mockIo.emitted.find((e) => e.event === "game:over");
    expect(overEvent).toBeDefined();
    const data = overEvent!.args[0] as any;
    expect(data.result).toBe("white_win");
    expect(data.reason).toBe("checkmate");
    expect(typeof data.whiteRatingChange).toBe("number");
    expect(typeof data.blackRatingChange).toBe("number");
    // Winner gains, loser loses
    expect(data.whiteRatingChange).toBeGreaterThan(0);
    expect(data.blackRatingChange).toBeLessThan(0);
  });

  it("onGameOver rating changes are symmetric for draw", () => {
    room.addPlayer("s1", { id: "s1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });
    room.addPlayer("s2", { id: "s2", username: "B", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });

    room.onGameOver!("draw", "draw_agreement");

    const data = mockIo.emitted.find((e) => e.event === "game:over")!.args[0] as any;
    // Equal rated players drawing → ~0 change each
    expect(Math.abs(data.whiteRatingChange)).toBeLessThanOrEqual(1);
    expect(Math.abs(data.blackRatingChange)).toBeLessThanOrEqual(1);
  });

  it("onDisconnect emits game:opponent:disconnected", () => {
    room.onDisconnect!("s1", 30000);
    const evt = mockIo.emitted.find((e) => e.event === "game:opponent:disconnected");
    expect(evt).toBeDefined();
    expect((evt!.args[0] as any).gracePeriodMs).toBe(30000);
  });

  it("onReconnect emits game:opponent:reconnected", () => {
    room.onReconnect!("s1");
    expect(mockIo.emitted.find((e) => e.event === "game:opponent:reconnected")).toBeDefined();
  });

  it("onSpectators emits game:spectators with count", () => {
    room.onSpectators!(3);
    const evt = mockIo.emitted.find((e) => e.event === "game:spectators");
    expect((evt!.args[0] as any).count).toBe(3);
  });

  it("onDrawOffered emits game:draw:offered", () => {
    room.onDrawOffered!("w");
    const evt = mockIo.emitted.find((e) => e.event === "game:draw:offered");
    expect((evt!.args[0] as any).from).toBe("w");
  });

  it("onClockSync emits game:clock", () => {
    const clock = { whiteMs: 250000, blackMs: 280000, activeColor: "w" as const, lastSyncAt: 0 };
    room.onClockSync!(clock);
    expect(mockIo.emitted.find((e) => e.event === "game:clock")).toBeDefined();
  });

  it("retries archiveGame once after failure, then logs error on second failure", async () => {
    vi.useFakeTimers();
    vi.mocked(log.warn).mockClear();
    vi.mocked(log.error).mockClear();
    const { archiveGame } = await import("../services/persistence");
    const dbError = new Error("DB connection lost");
    vi.mocked(archiveGame).mockRejectedValue(dbError);

    room.addPlayer("s1", { id: "s1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });
    room.addPlayer("s2", { id: "s2", username: "B", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });

    room.onGameOver!("white_win", "checkmate");

    // First failure triggers warn
    await vi.advanceTimersByTimeAsync(0);
    expect(log.warn).toHaveBeenCalledWith("persistence", expect.stringContaining("archiveGame failed"), dbError);

    // After 2s delay, retry fires and fails again → log.error
    await vi.advanceTimersByTimeAsync(2_000);
    await vi.advanceTimersByTimeAsync(0);
    expect(log.error).toHaveBeenCalledWith("persistence", "archiveGame failed after retry", dbError);

    vi.useRealTimers();
  });

  it("retries archiveGame and succeeds on second attempt", async () => {
    vi.useFakeTimers();
    vi.mocked(log.warn).mockClear();
    vi.mocked(log.error).mockClear();
    const { archiveGame, updateRatings } = await import("../services/persistence");
    vi.mocked(archiveGame).mockReset();
    vi.mocked(updateRatings).mockReset();
    vi.mocked(updateRatings).mockResolvedValue(undefined);
    const dbError = new Error("DB connection lost");
    vi.mocked(archiveGame)
      .mockRejectedValueOnce(dbError)
      .mockResolvedValueOnce(undefined);

    room.addPlayer("s1", { id: "s1", username: "A", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });
    room.addPlayer("s2", { id: "s2", username: "B", rating: 1500, ratingDeviation: 200, volatility: 0.06, isAuthenticated: false });

    room.onGameOver!("white_win", "checkmate");

    // First failure triggers warn
    await vi.advanceTimersByTimeAsync(0);
    expect(log.warn).toHaveBeenCalledWith("persistence", expect.stringContaining("archiveGame failed"), dbError);

    // After 2s delay, retry succeeds — no log.error
    await vi.advanceTimersByTimeAsync(2_000);
    await vi.advanceTimersByTimeAsync(0);
    expect(log.error).not.toHaveBeenCalled();

    vi.useRealTimers();
  });
});
