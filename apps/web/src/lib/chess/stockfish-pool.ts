"use client";

import { StockfishManager } from "./stockfish-manager";
import type { EvalResult } from "./stockfish-manager";

/**
 * Singleton Stockfish pool.
 * Provides a single shared worker with priority-aware access.
 * AI moves (high priority) preempt coaching evals (low priority).
 *
 * Usage:
 *   const pool = getStockfishPool();
 *   await pool.init();
 *   pool.setLevel(5);
 *   const move = await pool.getBestMove(fen);       // high priority
 *   const eval = await pool.evaluate(fen, 12);      // normal priority (queued)
 */

let instance: StockfishPool | null = null;

export function getStockfishPool(): StockfishPool {
  if (!instance) {
    instance = new StockfishPool();
  }
  return instance;
}

export function destroyStockfishPool(): void {
  instance?.destroy();
  instance = null;
}

class StockfishPool {
  private manager = new StockfishManager();
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.manager.init().then(() => {
      this.initialized = true;
    });

    return this.initPromise;
  }

  get isReady(): boolean {
    return this.initialized;
  }

  get isDegraded(): boolean {
    return this.manager.isDegraded;
  }

  setLevel(level: number): void {
    this.manager.setLevel(level);
  }

  /** High-priority: get best move for AI play. */
  async getBestMove(fen: string): Promise<string> {
    return this.manager.getBestMove(fen);
  }

  /** Normal-priority: evaluate position for coaching. */
  async evaluate(fen: string, depth = 12): Promise<EvalResult> {
    return this.manager.evaluate(fen, depth);
  }

  stop(): void {
    this.manager.stop();
  }

  destroy(): void {
    this.manager.destroy();
    this.initialized = false;
    this.initPromise = null;
  }

  async reinit(): Promise<void> {
    this.manager.destroy();
    this.initialized = false;
    this.initPromise = null;
    return this.init();
  }
}
