/**
 * High-level API for Stockfish WASM engine.
 * Runs in a Web Worker to avoid blocking the UI thread.
 * Uses single-threaded lite build (~7MB) to avoid COOP/COEP conflicts with OAuth.
 */

type MessageHandler = (bestMove: string) => void;

export interface EvalResult {
  bestMove: string;
  score: { type: "cp" | "mate"; value: number };
}

type EvalHandler = (result: EvalResult) => void;

interface SkillConfig {
  skillLevel: number;
  depth: number;
  moveTime: number; // ms
}

// 10 difficulty levels mapped to Stockfish UCI parameters
const LEVEL_CONFIGS: Record<number, SkillConfig> = {
  1:  { skillLevel: 0,  depth: 1,  moveTime: 100 },
  2:  { skillLevel: 2,  depth: 2,  moveTime: 200 },
  3:  { skillLevel: 4,  depth: 4,  moveTime: 300 },
  4:  { skillLevel: 6,  depth: 6,  moveTime: 500 },
  5:  { skillLevel: 8,  depth: 8,  moveTime: 800 },
  6:  { skillLevel: 10, depth: 10, moveTime: 1000 },
  7:  { skillLevel: 13, depth: 12, moveTime: 1500 },
  8:  { skillLevel: 16, depth: 14, moveTime: 2000 },
  9:  { skillLevel: 18, depth: 16, moveTime: 3000 },
  10: { skillLevel: 20, depth: 20, moveTime: 5000 },
};

export class StockfishManager {
  private worker: Worker | null = null;
  private isReady = false;
  private pendingResolve: MessageHandler | null = null;
  private pendingReject: ((err: Error) => void) | null = null;
  private level: number = 3;
  private timeoutMs: number = 15_000;
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private _isDegraded = false;

  /** Whether Stockfish has entered a degraded state (WASM crash, timeout, etc.) */
  get isDegraded(): boolean {
    return this._isDegraded;
  }

  /** Initialize the Stockfish Web Worker. */
  async init(): Promise<void> {
    if (this.worker) return;

    return new Promise<void>((resolve, reject) => {
      try {
        this.worker = new Worker("/stockfish/stockfish.js");

        this.worker.onmessage = (e: MessageEvent<string>) => {
          const line = typeof e.data === "string" ? e.data : String(e.data);

          if (line === "uciok") {
            this.isReady = true;
            resolve();
          }

          // Parse bestmove response
          if (line.startsWith("bestmove")) {
            if (this.timeoutId) {
              clearTimeout(this.timeoutId);
              this.timeoutId = null;
            }
            const bestMove = line.split(" ")[1];
            if (bestMove && this.pendingResolve) {
              this.pendingResolve(bestMove);
              this.pendingResolve = null;
              this.pendingReject = null;
            }
          }
        };

        this.worker.onerror = (err) => {
          this._isDegraded = true;
          reject(new Error(`Stockfish worker error: ${err.message}`));
        };

        this.send("uci");
      } catch (err) {
        reject(err);
      }
    });
  }

  /** Send a UCI command to Stockfish. */
  private send(command: string): void {
    this.worker?.postMessage(command);
  }

  /** Set the difficulty level (1-10). */
  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(10, level));
    const config = LEVEL_CONFIGS[this.level]!;
    this.send(`setoption name Skill Level value ${config.skillLevel}`);
  }

  /** Get the best move for the current position. Rejects after timeoutMs. */
  async getBestMove(fen: string): Promise<string> {
    if (!this.worker || !this.isReady) {
      throw new Error("Stockfish not initialized. Call init() first.");
    }

    const config = LEVEL_CONFIGS[this.level]!;

    return new Promise<string>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;

      this.timeoutId = setTimeout(() => {
        this._isDegraded = true;
        this.pendingResolve = null;
        this.pendingReject = null;
        this.send("stop");
        reject(new Error("Stockfish timed out"));
      }, this.timeoutMs);

      this.send(`position fen ${fen}`);
      this.send(`go depth ${config.depth} movetime ${config.moveTime}`);
    });
  }

  /**
   * Evaluate a position: returns the best move AND the engine score.
   * Uses depth 12 by default for quick coaching evaluation.
   */
  async evaluate(fen: string, depth = 12): Promise<EvalResult> {
    if (!this.worker || !this.isReady) {
      throw new Error("Stockfish not initialized. Call init() first.");
    }

    return new Promise<EvalResult>((resolve, reject) => {
      let lastScore: EvalResult["score"] = { type: "cp", value: 0 };

      const originalHandler = this.worker!.onmessage;

      this.worker!.onmessage = (e: MessageEvent<string>) => {
        const line = typeof e.data === "string" ? e.data : String(e.data);

        // Parse "info ... score cp X ..." or "info ... score mate X ..."
        if (line.startsWith("info") && line.includes("score")) {
          const cpMatch = line.match(/score cp (-?\d+)/);
          const mateMatch = line.match(/score mate (-?\d+)/);
          if (cpMatch) {
            lastScore = { type: "cp", value: parseInt(cpMatch[1]!, 10) };
          } else if (mateMatch) {
            lastScore = { type: "mate", value: parseInt(mateMatch[1]!, 10) };
          }
        }

        // Parse "bestmove ..."
        if (line.startsWith("bestmove")) {
          if (this.timeoutId) {
            clearTimeout(this.timeoutId);
            this.timeoutId = null;
          }
          this.worker!.onmessage = originalHandler;
          const bestMove = line.split(" ")[1];
          if (bestMove) {
            resolve({ bestMove, score: lastScore });
          } else {
            reject(new Error("No bestmove in response"));
          }
        }
      };

      this.timeoutId = setTimeout(() => {
        this.worker!.onmessage = originalHandler;
        this.send("stop");
        reject(new Error("Stockfish evaluate timed out"));
      }, this.timeoutMs);

      this.send(`position fen ${fen}`);
      this.send(`go depth ${depth}`);
    });
  }

  /** Stop any ongoing search. */
  stop(): void {
    this.send("stop");
  }

  /** Re-initialize after degraded state. */
  async reinit(): Promise<void> {
    this.destroy();
    this._isDegraded = false;
    return this.init();
  }

  /** Clean up the worker. Rejects any pending promise. */
  destroy(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.pendingReject) {
      this.pendingReject(new Error("Stockfish destroyed"));
    }
    this.stop();
    this.worker?.terminate();
    this.worker = null;
    this.isReady = false;
    this.pendingResolve = null;
    this.pendingReject = null;
  }
}
