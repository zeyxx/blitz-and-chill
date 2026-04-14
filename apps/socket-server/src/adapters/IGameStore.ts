import type { GameRoom } from "../game/GameRoom.js";

/**
 * Adapter interface for game room storage.
 * In-memory by default; swap for RedisGameStore to enable true HA.
 */
export interface IGameStore {
  set(gameId: string, room: GameRoom): void;
  get(gameId: string): GameRoom | undefined;
  delete(gameId: string): boolean;
  entries(): IterableIterator<[string, GameRoom]>;
  readonly size: number;
}
