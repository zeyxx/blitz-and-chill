import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mock @/lib/socket — must be before importing the hook
// ---------------------------------------------------------------------------
const mockSocket = {
  connected: false,
  connect: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
};

const mockGetSocket = vi.fn(() => mockSocket);
const mockIsClientSide = vi.fn(() => true);

const mockConnectWithAuth = vi.fn(async () => mockSocket);

vi.mock("@/lib/socket", () => ({
  getSocket: (...args: unknown[]) => mockGetSocket(...args),
  connectWithAuth: (...args: unknown[]) => mockConnectWithAuth(...args),
  isClientSide: (...args: unknown[]) => mockIsClientSide(...args),
  getReconnectFailed: () => false,
  subscribeReconnectFailed: () => () => {},
}));

// Import after mock registration
import { useSocket } from "../hooks/useSocket";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
beforeEach(() => {
  vi.clearAllMocks();
  mockSocket.connected = false;
  mockSocket.connect.mockReset();
  mockSocket.on.mockReset();
  mockSocket.off.mockReset();
  mockGetSocket.mockReturnValue(mockSocket);
  mockConnectWithAuth.mockResolvedValue(mockSocket);
  mockIsClientSide.mockReturnValue(true);
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("useSocket", () => {
  // 1. SSR safety ----------------------------------------------------------
  describe("SSR safety", () => {
    it("returns isConnected=false and socket=null on server", () => {
      mockIsClientSide.mockReturnValue(false);

      const { result } = renderHook(() => useSocket());

      expect(result.current.isConnected).toBe(false);
      expect(result.current.socket).toBeNull();
    });

    it("does not call getSocket on server", () => {
      mockIsClientSide.mockReturnValue(false);

      renderHook(() => useSocket());

      expect(mockGetSocket).not.toHaveBeenCalled();
    });
  });

  // 2. Client-side socket instance -----------------------------------------
  describe("client-side socket", () => {
    it("returns the socket instance from getSocket", () => {
      const { result } = renderHook(() => useSocket());

      expect(result.current.socket).toBe(mockSocket);
    });
  });

  // 3. isConnected reflects socket.connected --------------------------------
  describe("isConnected", () => {
    it("returns false when socket is not connected", () => {
      mockSocket.connected = false;

      const { result } = renderHook(() => useSocket());

      expect(result.current.isConnected).toBe(false);
    });

    it("returns true when socket is already connected", () => {
      mockSocket.connected = true;

      const { result } = renderHook(() => useSocket());

      expect(result.current.isConnected).toBe(true);
    });
  });

  // 4. Subscribes to connect/disconnect events via useSyncExternalStore -----
  describe("event subscription", () => {
    it("subscribes to connect and disconnect events on mount", () => {
      renderHook(() => useSocket());

      expect(mockSocket.on).toHaveBeenCalledWith("connect", expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith("disconnect", expect.any(Function));
    });

    it("updates isConnected when connect event fires", () => {
      const { result } = renderHook(() => useSocket());

      expect(result.current.isConnected).toBe(false);

      // Simulate the socket becoming connected:
      // The subscribe function registered a callback via socket.on("connect", cb).
      // We retrieve that callback and invoke it, also toggling the connected flag.
      const connectCallback = mockSocket.on.mock.calls.find(
        (call: unknown[]) => call[0] === "connect"
      )![1] as () => void;

      act(() => {
        mockSocket.connected = true;
        connectCallback();
      });

      expect(result.current.isConnected).toBe(true);
    });

    it("updates isConnected when disconnect event fires", () => {
      mockSocket.connected = true;
      const { result } = renderHook(() => useSocket());

      expect(result.current.isConnected).toBe(true);

      const disconnectCallback = mockSocket.on.mock.calls.find(
        (call: unknown[]) => call[0] === "disconnect"
      )![1] as () => void;

      act(() => {
        mockSocket.connected = false;
        disconnectCallback();
      });

      expect(result.current.isConnected).toBe(false);
    });
  });

  // 5. Calls connectWithAuth() if not already connected --------------------
  describe("auto-connect", () => {
    it("calls connectWithAuth() when socket is not connected", () => {
      mockSocket.connected = false;

      renderHook(() => useSocket());

      expect(mockConnectWithAuth).toHaveBeenCalledTimes(1);
    });

    it("does not call connectWithAuth() when already connected", () => {
      mockSocket.connected = true;

      renderHook(() => useSocket());

      expect(mockConnectWithAuth).not.toHaveBeenCalled();
    });
  });

  // 6. Cleanup: removes listeners on unmount --------------------------------
  describe("cleanup on unmount", () => {
    it("removes connect and disconnect listeners on unmount", () => {
      const { unmount } = renderHook(() => useSocket());

      // Capture the callbacks that were registered
      const connectCallback = mockSocket.on.mock.calls.find(
        (call: unknown[]) => call[0] === "connect"
      )![1];
      const disconnectCallback = mockSocket.on.mock.calls.find(
        (call: unknown[]) => call[0] === "disconnect"
      )![1];

      unmount();

      expect(mockSocket.off).toHaveBeenCalledWith("connect", connectCallback);
      expect(mockSocket.off).toHaveBeenCalledWith("disconnect", disconnectCallback);
    });

    it("does not attempt cleanup on server side", () => {
      mockIsClientSide.mockReturnValue(false);

      const { unmount } = renderHook(() => useSocket());
      unmount();

      expect(mockSocket.off).not.toHaveBeenCalled();
    });
  });
});
