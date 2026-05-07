import { describe, it, expect, beforeEach } from "vitest";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { buildLocalCompletedGame } from "@/lib/chess-personality/local-games/record-on-transition";
import type { MoveRecord } from "@blitzchill/shared";

/**
 * useOnlineGameRecord is a thin React effect wrapper around two things:
 *   (a) buildLocalCompletedGame — pure function, testable here directly
 *   (b) useLocalGamesStore.recordGame — already covered by store tests
 *
 * renderHook is broken under jsdom + React 19.2 in this repo (see
 * local-games-store.test.ts header). So we cover the data-shape contract
 * the hook depends on, which is the part most likely to silently break:
 *   - mode === "online" defaults correctly
 *   - onlineGameId carries through
 *   - stockfishLevel is undefined for online games (was required before)
 *   - recording multiple online games does not collide on id or shape
 */

const move: MoveRecord = {
  san: "e4",
  fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
  from: "e2",
  to: "e4",
  moveNumber: 1,
  timeSpentMs: 1200,
  timestamp: 1_700_000_000_000,
};

describe("online game recording (useOnlineGameRecord contract)", () => {
  beforeEach(() => {
    useLocalGamesStore.setState({ games: [] });
  });

  it("builds an online game with mode='online' and no stockfishLevel", () => {
    const game = buildLocalCompletedGame(
      {
        isGameOver: true,
        moves: [move],
        result: "white_win",
        endReason: "checkmate",
        playerColor: "w",
        mode: "online",
        onlineGameId: "abc12345",
      },
      1_700_000_000_000,
      "id-1",
    );

    expect(game.mode).toBe("online");
    expect(game.onlineGameId).toBe("abc12345");
    expect(game.stockfishLevel).toBeUndefined();
    expect(game.completedAt).toBe(1_700_000_000_000);
    expect(game.playerColor).toBe("w");
    expect(game.result).toBe("white_win");
    expect(game.moves).toEqual([move]);
  });

  it("defaults mode='solo' when not provided (backward compat)", () => {
    const game = buildLocalCompletedGame(
      {
        isGameOver: true,
        moves: [move],
        result: "draw",
        endReason: "stalemate",
        playerColor: "b",
        stockfishLevel: 3,
      },
      1_700_000_000_000,
      "id-2",
    );

    expect(game.mode).toBe("solo");
    expect(game.stockfishLevel).toBe(3);
    expect(game.onlineGameId).toBeUndefined();
  });

  it("piping multiple online games into the store preserves order and ids", () => {
    const store = useLocalGamesStore.getState();
    for (let i = 0; i < 3; i++) {
      store.recordGame(
        buildLocalCompletedGame(
          {
            isGameOver: true,
            moves: [move],
            result: "white_win",
            endReason: "resignation",
            playerColor: "w",
            mode: "online",
            onlineGameId: `game-${i}`,
          },
          1_700_000_000_000 + i,
          `id-${i}`,
        ),
      );
    }
    const games = useLocalGamesStore.getState().games;
    expect(games).toHaveLength(3);
    expect(games.map((g) => g.onlineGameId)).toEqual(["game-0", "game-1", "game-2"]);
    expect(games.every((g) => g.mode === "online")).toBe(true);
    expect(new Set(games.map((g) => g.id)).size).toBe(3);
  });

  it("online games contribute to the cumulative counter that gates the mint CTA", () => {
    const store = useLocalGamesStore.getState();
    // 3 solo + 2 online = 5 total → mint gate satisfied
    for (let i = 0; i < 3; i++) {
      store.recordGame(
        buildLocalCompletedGame(
          {
            isGameOver: true,
            moves: [move],
            result: "white_win",
            endReason: "checkmate",
            playerColor: "w",
            stockfishLevel: 1,
          },
          1_700_000_000_000 + i,
          `solo-${i}`,
        ),
      );
    }
    for (let i = 0; i < 2; i++) {
      store.recordGame(
        buildLocalCompletedGame(
          {
            isGameOver: true,
            moves: [move],
            result: "black_win",
            endReason: "resignation",
            playerColor: "w",
            mode: "online",
            onlineGameId: `online-${i}`,
          },
          1_700_000_000_100 + i,
          `online-${i}`,
        ),
      );
    }
    const games = useLocalGamesStore.getState().games;
    expect(games.length).toBeGreaterThanOrEqual(5);
    expect(games.filter((g) => g.mode === "online")).toHaveLength(2);
    expect(games.filter((g) => g.mode === "solo")).toHaveLength(3);
  });
});
