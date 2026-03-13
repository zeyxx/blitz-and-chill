/**
 * E2E test: boots a real Socket.IO server, connects two clients,
 * and plays Scholar's mate to completion.
 *
 * This is the highest-confidence test in the suite — no mocks.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createServer, type Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  GameState,
  MoveResult,
  TimeControl,
} from "@blitzchill/shared";
import { GameManager } from "../game/GameManager";
import { registerGameHandlers } from "../handlers/game-handlers";
import { RateLimiter } from "../middleware/rate-limiter";
import { wireRoomEvents } from "../utils/room-events";
import { anonPlayer } from "../utils/player";

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedClientSocket = ClientSocket<ServerToClientEvents, ClientToServerEvents>;

const TEST_PORT = 0; // Let OS assign a free port
const TC: TimeControl = { base: 300, increment: 3, label: "5+3", preset: "blitz" };

let httpServer: HttpServer;
let io: TypedServer;
let manager: GameManager;
let rateLimiter: RateLimiter;
let serverUrl: string;

function createClient(): TypedClientSocket {
  return ioClient(serverUrl, {
    transports: ["websocket"],
    autoConnect: false,
  }) as unknown as TypedClientSocket;
}

function waitForEvent<T>(socket: TypedClientSocket, event: string, timeout = 3000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${event}`)), timeout);
    (socket as any).once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

function emitMove(
  socket: TypedClientSocket,
  from: string,
  to: string,
  promotion?: string
): Promise<MoveResult> {
  return new Promise((resolve) => {
    socket.emit("game:move", { from, to, ...(promotion ? { promotion } : {}) }, (result) => {
      resolve(result);
    });
  });
}

function emitJoin(socket: TypedClientSocket, gameId: string): Promise<GameState | null> {
  return new Promise((resolve) => {
    socket.emit("game:join", { gameId }, (state) => {
      resolve(state);
    });
  });
}

function emitCreate(socket: TypedClientSocket): Promise<string> {
  return new Promise((resolve) => {
    socket.emit("game:create", { timeControl: TC }, (data) => {
      resolve(data.gameId);
    });
  });
}

function connectSocket(socket: TypedClientSocket): Promise<void> {
  return new Promise((resolve) => {
    socket.once("connect", () => resolve());
    socket.connect();
  });
}

beforeAll(async () => {
  httpServer = createServer();
  manager = new GameManager();
  rateLimiter = new RateLimiter();

  io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  io.on("connection", (socket) => {
    registerGameHandlers(io as any, socket as any, manager, rateLimiter);
  });

  await new Promise<void>((resolve) => {
    httpServer.listen(TEST_PORT, () => resolve());
  });

  const addr = httpServer.address();
  const port = typeof addr === "object" && addr ? addr.port : 3099;
  serverUrl = `http://localhost:${port}`;
});

afterAll(() => {
  manager.destroy();
  rateLimiter.destroy();
  io.close();
  httpServer.close();
});

describe("E2E: full game lifecycle", () => {
  it("two clients play Scholar's mate via challenge link", async () => {
    const white = createClient();
    const black = createClient();

    try {
      // 1. Connect both clients
      await Promise.all([connectSocket(white), connectSocket(black)]);
      expect(white.connected).toBe(true);
      expect(black.connected).toBe(true);

      // 2. White creates game
      const gameId = await emitCreate(white);
      expect(gameId).toBeTruthy();
      expect(typeof gameId).toBe("string");

      // 3. Black joins → game starts
      const statePromise = waitForEvent<GameState>(white, "game:state");
      const joinState = await emitJoin(black, gameId);
      expect(joinState).not.toBeNull();
      expect(joinState!.status).toBe("active");

      // White also gets broadcasted game:state
      const broadcastState = await statePromise;
      expect(broadcastState.status).toBe("active");
      expect(broadcastState.white).not.toBeNull();
      expect(broadcastState.black).not.toBeNull();

      // 4. Play Scholar's mate: 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#
      const moves = [
        { socket: white, from: "e2", to: "e4" },
        { socket: black, from: "e7", to: "e5" },
        { socket: white, from: "f1", to: "c4" },
        { socket: black, from: "b8", to: "c6" },
        { socket: white, from: "d1", to: "h5" },
        { socket: black, from: "g8", to: "f6" },
        // Qxf7# — checkmate
      ];

      for (const m of moves) {
        const result = await emitMove(m.socket, m.from, m.to);
        expect(result.valid).toBe(true);
      }

      // 5. Final move: Qxf7# — expect game:over event
      const gameOverPromise = waitForEvent<{ result: string; reason: string }>(
        black,
        "game:over"
      );
      const mateResult = await emitMove(white, "h5", "f7");
      expect(mateResult.valid).toBe(true);

      // 6. Verify game:over
      const gameOver = await gameOverPromise;
      expect(gameOver.result).toBe("white_win");
      expect(gameOver.reason).toBe("checkmate");

      // 7. Further moves should be rejected
      const postGameMove = await emitMove(black, "a7", "a6");
      expect(postGameMove.valid).toBe(false);
    } finally {
      white.disconnect();
      black.disconnect();
    }
  });

  it("resignation ends game correctly", async () => {
    const white = createClient();
    const black = createClient();

    try {
      await Promise.all([connectSocket(white), connectSocket(black)]);

      const gameId = await emitCreate(white);
      await emitJoin(black, gameId);

      // Play one move to confirm game is active
      const moveResult = await emitMove(white, "e2", "e4");
      expect(moveResult.valid).toBe(true);

      // Black resigns
      const gameOverPromise = waitForEvent<{ result: string; reason: string }>(
        white,
        "game:over"
      );
      black.emit("game:resign");

      const gameOver = await gameOverPromise;
      expect(gameOver.result).toBe("white_win");
      expect(gameOver.reason).toBe("resignation");
    } finally {
      white.disconnect();
      black.disconnect();
    }
  });

  it("draw agreement works end-to-end", async () => {
    const white = createClient();
    const black = createClient();

    try {
      await Promise.all([connectSocket(white), connectSocket(black)]);

      const gameId = await emitCreate(white);
      await emitJoin(black, gameId);

      // Play a move so the game is in progress
      await emitMove(white, "e2", "e4");

      // White offers draw
      const drawOfferedPromise = waitForEvent<{ from: string }>(black, "game:draw:offered");
      white.emit("game:draw:offer");
      const offered = await drawOfferedPromise;
      expect(offered.from).toBe("w");

      // Black accepts
      const gameOverPromise = waitForEvent<{ result: string; reason: string }>(
        white,
        "game:over"
      );
      black.emit("game:draw:accept");

      const gameOver = await gameOverPromise;
      expect(gameOver.result).toBe("draw");
      expect(gameOver.reason).toBe("draw_agreement");
    } finally {
      white.disconnect();
      black.disconnect();
    }
  });

  it("spectator joins full game and receives moves", async () => {
    const white = createClient();
    const black = createClient();
    const spectator = createClient();

    try {
      await Promise.all([
        connectSocket(white),
        connectSocket(black),
        connectSocket(spectator),
      ]);

      const gameId = await emitCreate(white);
      await emitJoin(black, gameId);

      // Spectator joins
      const specState = await emitJoin(spectator, gameId);
      expect(specState).not.toBeNull();
      expect(specState!.status).toBe("active");

      // Spectator receives move broadcast
      const movePromise = waitForEvent<{ move: { san: string } }>(spectator, "game:moved");
      await emitMove(white, "e2", "e4");
      const moveData = await movePromise;
      expect(moveData.move.san).toBe("e4");
    } finally {
      white.disconnect();
      black.disconnect();
      spectator.disconnect();
    }
  });

  it("invalid move is rejected", async () => {
    const white = createClient();
    const black = createClient();

    try {
      await Promise.all([connectSocket(white), connectSocket(black)]);

      const gameId = await emitCreate(white);
      await emitJoin(black, gameId);

      // Try illegal move (knight to e4)
      const result = await emitMove(white, "b1", "e4");
      expect(result.valid).toBe(false);

      // Wrong turn (black tries to move on white's turn)
      const wrongTurn = await emitMove(black, "e7", "e5");
      expect(wrongTurn.valid).toBe(false);
    } finally {
      white.disconnect();
      black.disconnect();
    }
  });
});
