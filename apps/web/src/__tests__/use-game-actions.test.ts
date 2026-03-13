import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { MoveData } from "@blitzchill/shared";

// ---------------------------------------------------------------------------
// Mock @/lib/socket — must be before importing the hook
// ---------------------------------------------------------------------------
const mockSocket = {
  connected: false,
  emit: vi.fn(),
};

const mockGetSocket = vi.fn(() => mockSocket);
const mockIsClientSide = vi.fn(() => true);

vi.mock("@/lib/socket", () => ({
  getSocket: (...args: unknown[]) => mockGetSocket(...args),
  isClientSide: (...args: unknown[]) => mockIsClientSide(...args),
}));

// Import after mock registration
import { useGameActions } from "../hooks/useGameActions";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const testMove: MoveData = { from: "e2", to: "e4" };

beforeEach(() => {
  vi.clearAllMocks();
  mockSocket.connected = true;
  mockSocket.emit.mockReset();
  mockGetSocket.mockReturnValue(mockSocket);
  mockIsClientSide.mockReturnValue(true);
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("useGameActions", () => {
  // 1. makeMove — valid ack --------------------------------------------------
  describe("makeMove", () => {
    it("emits 'game:move' with move data and resolves true on valid ack", async () => {
      mockSocket.emit.mockImplementation(
        (_event: string, _data: MoveData, ack: (result: { valid: boolean }) => void) => {
          ack({ valid: true });
        }
      );

      const { result } = renderHook(() => useGameActions());

      let resolved: boolean | undefined;
      await act(async () => {
        resolved = await result.current.makeMove(testMove);
      });

      expect(mockSocket.emit).toHaveBeenCalledWith(
        "game:move",
        testMove,
        expect.any(Function)
      );
      expect(resolved).toBe(true);
    });

    it("resolves false on invalid ack", async () => {
      mockSocket.emit.mockImplementation(
        (_event: string, _data: MoveData, ack: (result: { valid: boolean }) => void) => {
          ack({ valid: false });
        }
      );

      const { result } = renderHook(() => useGameActions());

      let resolved: boolean | undefined;
      await act(async () => {
        resolved = await result.current.makeMove(testMove);
      });

      expect(resolved).toBe(false);
    });
  });

  // 2. makeMove offline — socket not connected --------------------------------
  describe("makeMove offline", () => {
    it("returns false when isClientSide is false", async () => {
      mockIsClientSide.mockReturnValue(false);

      const { result } = renderHook(() => useGameActions());

      let resolved: boolean | undefined;
      await act(async () => {
        resolved = await result.current.makeMove(testMove);
      });

      expect(resolved).toBe(false);
      expect(mockSocket.emit).not.toHaveBeenCalled();
    });

    it("returns false when socket is not connected", async () => {
      mockSocket.connected = false;

      const { result } = renderHook(() => useGameActions());

      let resolved: boolean | undefined;
      await act(async () => {
        resolved = await result.current.makeMove(testMove);
      });

      expect(resolved).toBe(false);
      expect(mockSocket.emit).not.toHaveBeenCalled();
    });
  });

  // 3. resign -----------------------------------------------------------------
  describe("resign", () => {
    it("emits 'game:resign'", () => {
      const { result } = renderHook(() => useGameActions());

      act(() => {
        result.current.resign();
      });

      expect(mockSocket.emit).toHaveBeenCalledWith("game:resign");
    });
  });

  // 4. offerDraw --------------------------------------------------------------
  describe("offerDraw", () => {
    it("emits 'game:draw:offer' and calls onDrawOfferSent callback", () => {
      const onDrawOfferSent = vi.fn();

      const { result } = renderHook(() =>
        useGameActions(onDrawOfferSent)
      );

      act(() => {
        result.current.offerDraw();
      });

      expect(mockSocket.emit).toHaveBeenCalledWith("game:draw:offer");
      expect(onDrawOfferSent).toHaveBeenCalledTimes(1);
    });

    it("does not throw when onDrawOfferSent is not provided", () => {
      const { result } = renderHook(() => useGameActions());

      act(() => {
        result.current.offerDraw();
      });

      expect(mockSocket.emit).toHaveBeenCalledWith("game:draw:offer");
    });
  });

  // 5. acceptDraw -------------------------------------------------------------
  describe("acceptDraw", () => {
    it("emits 'game:draw:accept' and calls onDrawCleared callback", () => {
      const onDrawCleared = vi.fn();

      const { result } = renderHook(() =>
        useGameActions(undefined, onDrawCleared)
      );

      act(() => {
        result.current.acceptDraw();
      });

      expect(mockSocket.emit).toHaveBeenCalledWith("game:draw:accept");
      expect(onDrawCleared).toHaveBeenCalledTimes(1);
    });
  });

  // 6. declineDraw ------------------------------------------------------------
  describe("declineDraw", () => {
    it("emits 'game:draw:decline' and calls onDrawCleared callback", () => {
      const onDrawCleared = vi.fn();

      const { result } = renderHook(() =>
        useGameActions(undefined, onDrawCleared)
      );

      act(() => {
        result.current.declineDraw();
      });

      expect(mockSocket.emit).toHaveBeenCalledWith("game:draw:decline");
      expect(onDrawCleared).toHaveBeenCalledTimes(1);
    });
  });

  // 7. SSR safety — all actions return safely ---------------------------------
  describe("SSR safety", () => {
    beforeEach(() => {
      mockIsClientSide.mockReturnValue(false);
    });

    it("makeMove returns false on server", async () => {
      const { result } = renderHook(() => useGameActions());

      let resolved: boolean | undefined;
      await act(async () => {
        resolved = await result.current.makeMove(testMove);
      });

      expect(resolved).toBe(false);
      expect(mockSocket.emit).not.toHaveBeenCalled();
    });

    it("resign does not emit on server", () => {
      const { result } = renderHook(() => useGameActions());

      act(() => {
        result.current.resign();
      });

      expect(mockSocket.emit).not.toHaveBeenCalled();
    });

    it("offerDraw does not emit on server and does not call callback", () => {
      const onDrawOfferSent = vi.fn();
      const { result } = renderHook(() => useGameActions(onDrawOfferSent));

      act(() => {
        result.current.offerDraw();
      });

      expect(mockSocket.emit).not.toHaveBeenCalled();
      expect(onDrawOfferSent).not.toHaveBeenCalled();
    });

    it("acceptDraw does not emit on server and does not call callback", () => {
      const onDrawCleared = vi.fn();
      const { result } = renderHook(() =>
        useGameActions(undefined, onDrawCleared)
      );

      act(() => {
        result.current.acceptDraw();
      });

      expect(mockSocket.emit).not.toHaveBeenCalled();
      expect(onDrawCleared).not.toHaveBeenCalled();
    });

    it("declineDraw does not emit on server and does not call callback", () => {
      const onDrawCleared = vi.fn();
      const { result } = renderHook(() =>
        useGameActions(undefined, onDrawCleared)
      );

      act(() => {
        result.current.declineDraw();
      });

      expect(mockSocket.emit).not.toHaveBeenCalled();
      expect(onDrawCleared).not.toHaveBeenCalled();
    });
  });
});
