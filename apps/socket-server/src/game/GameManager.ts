import { randomBytes } from "node:crypto";
import { GameRoom } from "./GameRoom.js";
import type { GameConfig, PlayerInfo } from "@blitzchill/shared";
import type { IGameStore } from "../adapters/IGameStore.js";
import { InMemoryGameStore } from "../adapters/InMemoryGameStore.js";

import { GAME_ID_LENGTH, STALE_GAME_TTL_MS } from "../constants.js";

/**
 * Manages all active game rooms.
 * Accepts an IGameStore for storage — defaults to in-process Map.
 * Swap for RedisGameStore to enable cross-machine HA without changing this class.
 */
export class GameManager {
  private rooms: IGameStore;
  private socketToGame = new Map<string, string>(); // socketId → gameId
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor(store: IGameStore = new InMemoryGameStore()) {
    this.rooms = store;
    // Periodically clean up stale/completed games
    this.cleanupInterval = setInterval(() => this.cleanup(), 60_000);
  }

  /** Generate a short, URL-friendly game ID. */
  private generateId(): string {
    let id: string;
    do {
      id = randomBytes(GAME_ID_LENGTH)
        .toString("base64url")
        .slice(0, GAME_ID_LENGTH);
    } while (this.rooms.get(id) !== undefined);
    return id;
  }

  /** Create a new game room. Returns the room. */
  createGame(config: GameConfig): GameRoom {
    const id = this.generateId();
    const room = new GameRoom(id, config);
    this.rooms.set(id, room);
    return room;
  }

  /** Get a game room by ID. */
  getGame(gameId: string): GameRoom | undefined {
    return this.rooms.get(gameId);
  }

  /** Track which game a socket is in. */
  associateSocket(socketId: string, gameId: string): void {
    this.socketToGame.set(socketId, gameId);
  }

  /** Get the game a socket is currently in. */
  getGameForSocket(socketId: string): GameRoom | undefined {
    const gameId = this.socketToGame.get(socketId);
    if (!gameId) return undefined;
    return this.rooms.get(gameId);
  }

  /** Remove socket association (on disconnect). */
  dissociateSocket(socketId: string): void {
    this.socketToGame.delete(socketId);
  }

  /** Remove a completed/abandoned game. Cleans up socket associations. */
  removeGame(gameId: string): void {
    const room = this.rooms.get(gameId);
    if (room) {
      room.destroy();
      this.rooms.delete(gameId);
      // Clean up socket→game associations pointing to this game
      for (const [socketId, gid] of this.socketToGame) {
        if (gid === gameId) this.socketToGame.delete(socketId);
      }
    }
  }

  /** Clean up stale games and orphaned socket associations. */
  private cleanup(): void {
    const now = Date.now();
    const removedIds = new Set<string>();

    for (const [id, room] of this.rooms.entries()) {
      const isFinished = room.status === "completed" || room.status === "abandoned" || room.status === "cancelled";
      const state = room.getState();
      const lastActivity = state.moves.length > 0
        ? state.moves[state.moves.length - 1]!.timestamp
        : room.createdAt;

      // Remove finished games after TTL
      if (isFinished && now - lastActivity > STALE_GAME_TTL_MS) {
        room.destroy();
        this.rooms.delete(id);
        removedIds.add(id);
      }

      // Remove waiting games that never started (after TTL from creation)
      if (room.status === "waiting" && now - room.createdAt > STALE_GAME_TTL_MS) {
        room.destroy();
        this.rooms.delete(id);
        removedIds.add(id);
      }
    }

    // Clean up orphaned socket→game associations
    if (removedIds.size > 0) {
      for (const [socketId, gameId] of this.socketToGame) {
        if (removedIds.has(gameId)) {
          this.socketToGame.delete(socketId);
        }
      }
    }
  }

  /** Get stats. */
  get stats() {
    let active = 0;
    let waiting = 0;
    for (const [, room] of this.rooms.entries()) {
      if (room.status === "active") active++;
      if (room.status === "waiting") waiting++;
    }
    return { total: this.rooms.size, active, waiting };
  }

  /** Shutdown — clean up all rooms. */
  destroy(): void {
    clearInterval(this.cleanupInterval);
    // Snapshot entries before iterating to avoid mutation during iteration
    for (const [id, room] of [...this.rooms.entries()]) {
      room.destroy();
      this.rooms.delete(id);
    }
    this.socketToGame.clear();
  }
}
