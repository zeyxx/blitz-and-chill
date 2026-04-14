import type { GameRoom } from "../game/GameRoom.js";
import type { IGameStore } from "./IGameStore.js";

/** Default in-process game store. Zero latency, single-machine only. */
export class InMemoryGameStore implements IGameStore {
  private readonly rooms = new Map<string, GameRoom>();

  set(gameId: string, room: GameRoom): void {
    this.rooms.set(gameId, room);
  }

  get(gameId: string): GameRoom | undefined {
    return this.rooms.get(gameId);
  }

  delete(gameId: string): boolean {
    return this.rooms.delete(gameId);
  }

  entries(): IterableIterator<[string, GameRoom]> {
    return this.rooms.entries();
  }

  get size(): number {
    return this.rooms.size;
  }
}
