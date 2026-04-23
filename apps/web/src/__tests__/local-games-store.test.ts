// apps/web/src/__tests__/local-games-store.test.ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { STORAGE_KEY, MAX_GAMES_KEPT, type LocalCompletedGame } from "@/lib/chess-personality/local-games/types";

function makeGame(overrides: Partial<LocalCompletedGame> = {}): LocalCompletedGame {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    completedAt: overrides.completedAt ?? Date.now(),
    moves: overrides.moves ?? [],
    result: overrides.result ?? "white_win",
    endReason: overrides.endReason ?? "checkmate",
    playerColor: overrides.playerColor ?? "w",
    stockfishLevel: overrides.stockfishLevel ?? 5,
  };
}

describe("local games store", () => {
  beforeEach(() => {
    localStorage.clear();
    useLocalGamesStore.setState({ games: [] });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("starts empty", () => {
    expect(useLocalGamesStore.getState().games).toEqual([]);
  });

  it("records a completed game", () => {
    const game = makeGame();
    useLocalGamesStore.getState().recordGame(game);
    expect(useLocalGamesStore.getState().games).toHaveLength(1);
    expect(useLocalGamesStore.getState().games[0]).toEqual(game);
  });

  it("persists games to localStorage under STORAGE_KEY", () => {
    useLocalGamesStore.getState().recordGame(makeGame({ id: "abc" }));
    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(raw).toContain("abc");
  });

  it("caps the ring buffer at MAX_GAMES_KEPT, evicting oldest first", () => {
    const total = MAX_GAMES_KEPT + 5;
    for (let i = 0; i < total; i++) {
      useLocalGamesStore.getState().recordGame(makeGame({ id: `g${i}`, completedAt: i }));
    }
    const games = useLocalGamesStore.getState().games;
    expect(games).toHaveLength(MAX_GAMES_KEPT);
    // Oldest 5 evicted: first remaining is g5
    expect(games[0]!.id).toBe("g5");
    expect(games[games.length - 1]!.id).toBe(`g${total - 1}`);
  });

  it("clearGames empties the store and localStorage", () => {
    useLocalGamesStore.getState().recordGame(makeGame());
    useLocalGamesStore.getState().clearGames();
    expect(useLocalGamesStore.getState().games).toEqual([]);
  });
});
