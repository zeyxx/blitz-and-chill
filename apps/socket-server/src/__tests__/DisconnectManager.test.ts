import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { DisconnectManager } from "../game/DisconnectManager.js";
import { DISCONNECT_GRACE_MS, MAX_TOTAL_GRACE_MS } from "../constants.js";

describe("DisconnectManager", () => {
  let dm: DisconnectManager;

  beforeEach(() => {
    vi.useFakeTimers();
    dm = new DisconnectManager();
  });

  afterEach(() => {
    dm.destroy();
    vi.useRealTimers();
  });

  describe("handleDisconnect", () => {
    it("returns remaining grace ms (≤ DISCONNECT_GRACE_MS)", () => {
      const remaining = dm.handleDisconnect("s1", "w");
      expect(remaining).toBeGreaterThan(0);
      expect(remaining).toBeLessThanOrEqual(DISCONNECT_GRACE_MS);
    });

    it("does not fire onExpired immediately on first disconnect", () => {
      const onExpired = vi.fn();
      dm.onExpired = onExpired;
      dm.handleDisconnect("s1", "w");
      expect(onExpired).not.toHaveBeenCalled();
    });

    it("fires onExpired after grace period elapses", () => {
      const onExpired = vi.fn();
      dm.onExpired = onExpired;
      const remaining = dm.handleDisconnect("s1", "w");

      vi.advanceTimersByTime(remaining);
      expect(onExpired).toHaveBeenCalledWith("s1", "w");
      expect(onExpired).toHaveBeenCalledTimes(1);
    });

    it("remaining grace shrinks as a player reconnects repeatedly", () => {
      // Each reconnect cycle accumulates grace used, reducing remaining for future disconnects.
      // Cycle 1: use 25 000ms → accumulated = 25 000
      dm.handleDisconnect("s1", "w");
      vi.advanceTimersByTime(25_000);
      dm.handleReconnect("s1", "s1");

      // Cycle 2: use 25 000ms → accumulated = 50 000
      dm.handleDisconnect("s1", "w");
      vi.advanceTimersByTime(25_000);
      dm.handleReconnect("s1", "s1");

      // Cycle 3: remaining = min(30000, 60000-50000) = 10 000 — strictly less than DISCONNECT_GRACE_MS
      const remaining = dm.handleDisconnect("s1", "w");
      expect(remaining).toBe(10_000);
    });
  });

  describe("handleReconnect", () => {
    it("cancels the grace timer so onExpired is not fired", () => {
      const onExpired = vi.fn();
      dm.onExpired = onExpired;
      const remaining = dm.handleDisconnect("s1", "w");

      // Reconnect before timer fires
      vi.advanceTimersByTime(remaining / 2);
      dm.handleReconnect("s1", "s1-new");

      // Advance past the original timer — should NOT fire
      vi.advanceTimersByTime(remaining);
      expect(onExpired).not.toHaveBeenCalled();
    });

    it("migrates tracking to new socketId", () => {
      const onExpired = vi.fn();
      dm.onExpired = onExpired;

      dm.handleDisconnect("s1", "w");
      vi.advanceTimersByTime(5_000); // use 5s of grace
      dm.handleReconnect("s1", "s1-new");

      // Disconnect again with new socketId
      const remaining = dm.handleDisconnect("s1-new", "w");
      vi.advanceTimersByTime(remaining);

      expect(onExpired).toHaveBeenCalledWith("s1-new", "w");
    });

    it("accumulates grace used across reconnect cycles", () => {
      // Two reconnect cycles of 25 000ms each → total used = 50 000ms
      // Third disconnect: remaining = min(30000, 60000-50000) = 10 000 < DISCONNECT_GRACE_MS
      dm.handleDisconnect("s1", "w");
      vi.advanceTimersByTime(25_000);
      dm.handleReconnect("s1", "s1"); // accumulated: 25 000

      dm.handleDisconnect("s1", "w");
      vi.advanceTimersByTime(25_000);
      dm.handleReconnect("s1", "s1"); // accumulated: 50 000

      const remaining = dm.handleDisconnect("s1", "w");
      expect(remaining).toBeLessThan(DISCONNECT_GRACE_MS);
      expect(remaining).toBeGreaterThan(0);
    });
  });

  describe("destroy", () => {
    it("cancels all timers — no onExpired fires after destroy", () => {
      const onExpired = vi.fn();
      dm.onExpired = onExpired;
      const remaining = dm.handleDisconnect("s1", "w");

      dm.destroy();
      vi.advanceTimersByTime(remaining + 1_000);
      expect(onExpired).not.toHaveBeenCalled();
    });

    it("is idempotent", () => {
      dm.handleDisconnect("s1", "w");
      dm.destroy();
      dm.destroy(); // no error
    });
  });
});
