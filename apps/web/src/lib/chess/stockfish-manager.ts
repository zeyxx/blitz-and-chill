/**
 * High-level API for Stockfish WASM engine.
 * Runs in a Web Worker to avoid blocking the UI thread.
 * Uses multi-threaded lite build (~7MB) when crossOriginIsolated, single-thread fallback otherwise.
 *
 * All commands are queued — only one `go` command runs at a time.
 * This eliminates the need for multiple workers and fragile onmessage swaps.
 */

export interface EvalResult {
  bestMove: string;
  score: { type: "cp" | "mate"; value: number };
}

interface SkillConfig {
  skillLevel: number;
  depth: number;
  moveTime: number; // ms
}

// 10 difficulty levels mapped to Stockfish UCI parameters
// Reduced moveTime for snappier feel. Depth is the primary strength control.
// Stockfish stops at whichever comes first (depth OR moveTime).
const LEVEL_CONFIGS: Record<number, SkillConfig> = {
  1:  { skillLevel: 0,  depth: 1,  moveTime: 50 },
  2:  { skillLevel: 2,  depth: 2,  moveTime: 100 },
  3:  { skillLevel: 4,  depth: 4,  moveTime: 150 },
  4:  { skillLevel: 6,  depth: 6,  moveTime: 250 },
  5:  { skillLevel: 8,  depth: 8,  moveTime: 400 },
  6:  { skillLevel: 10, depth: 10, moveTime: 600 },
  7:  { skillLevel: 13, depth: 12, moveTime: 800 },
  8:  { skillLevel: 16, depth: 14, moveTime: 1200 },
  9:  { skillLevel: 18, depth: 16, moveTime: 2000 },
  10: { skillLevel: 20, depth: 20, moveTime: 3000 },
};

type QueuedCommand = {
  type: "bestmove";
  fen: string;
  resolve: (bestMove: string) => void;
  reject: (err: Error) => void;
} | {
  type: "evaluate";
  fen: string;
  depth: number;
  resolve: (result: EvalResult) => void;
  reject: (err: Error) => void;
};

export class StockfishManager {
  private worker: Worker | null = null;
  private isReady = false;
  private level: number = 3;
  private timeoutMs: number = 15_000;
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private _isDegraded = false;

  // Command queue — ensures only one `go` runs at a time
  private queue: QueuedCommand[] = [];
  private current: QueuedCommand | null = null;
  private lastScore: EvalResult["score"] = { type: "cp", value: 0 };

  get isDegraded(): boolean {
    return this._isDegraded;
  }

  async init(): Promise<void> {
    if (this.worker) return;

    return new Promise<void>((resolve, reject) => {
      try {
        this.worker = new Worker("/stockfish/stockfish.js");

        this.worker.onmessage = (e: MessageEvent<string>) => {
          const line = typeof e.data === "string" ? e.data : String(e.data);

          if (line === "uciok") {
            this.isReady = true;
            this.configureThreads();
            resolve();
            return;
          }

          this.handleLine(line);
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

  private configureThreads(): void {
    if (typeof globalThis.crossOriginIsolated !== "undefined" && globalThis.crossOriginIsolated) {
      const threads = Math.min(navigator.hardwareConcurrency ?? 1, 4);
      if (threads > 1) {
        this.send(`setoption name Threads value ${threads}`);
      }
    }
  }

  private send(command: string): void {
    this.worker?.postMessage(command);
  }

  /** Unified message handler — dispatches to the current queued command. */
  private handleLine(line: string): void {
    if (!this.current) return;

    // Parse score from info lines (used by evaluate)
    if (line.startsWith("info") && line.includes("score")) {
      const cpMatch = line.match(/score cp (-?\d+)/);
      const mateMatch = line.match(/score mate (-?\d+)/);
      if (cpMatch) {
        this.lastScore = { type: "cp", value: parseInt(cpMatch[1]!, 10) };
      } else if (mateMatch) {
        this.lastScore = { type: "mate", value: parseInt(mateMatch[1]!, 10) };
      }
    }

    // Parse bestmove — completes the current command
    if (line.startsWith("bestmove")) {
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }

      const bestMove = line.split(" ")[1];
      const cmd = this.current;
      this.current = null;

      // cmd may be null if stop() was called after the search already completed
      if (cmd) {
        if (!bestMove) {
          cmd.reject(new Error("No bestmove in response"));
        } else if (cmd.type === "bestmove") {
          cmd.resolve(bestMove);
        } else {
          cmd.resolve({ bestMove, score: this.lastScore });
        }
      }

      // Process next in queue
      this.processQueue();
    }
  }

  /** Start processing the next command if idle. */
  private processQueue(): void {
    if (this.current || this.queue.length === 0) return;

    const cmd = this.queue.shift()!;
    this.current = cmd;
    this.lastScore = { type: "cp", value: 0 };

    this.timeoutId = setTimeout(() => {
      this._isDegraded = true;
      const failedCmd = this.current;
      this.current = null;
      this.send("stop");
      failedCmd?.reject(new Error("Stockfish timed out"));
      this.processQueue();
    }, this.timeoutMs);

    this.send(`position fen ${cmd.fen}`);

    if (cmd.type === "bestmove") {
      const config = LEVEL_CONFIGS[this.level]!;
      this.send(`go depth ${config.depth} movetime ${config.moveTime}`);
    } else {
      this.send(`go depth ${cmd.depth}`);
    }
  }

  /** Enqueue a command. */
  private enqueue(cmd: QueuedCommand): void {
    this.queue.push(cmd);
    this.processQueue();
  }

  setLevel(level: number): void {
    this.level = Math.max(1, Math.min(10, level));
    const config = LEVEL_CONFIGS[this.level]!;
    this.send(`setoption name Skill Level value ${config.skillLevel}`);
  }

  /** Get the best move for the current position. */
  async getBestMove(fen: string): Promise<string> {
    if (!this.worker || !this.isReady) {
      throw new Error("Stockfish not initialized. Call init() first.");
    }
    return new Promise<string>((resolve, reject) => {
      this.enqueue({ type: "bestmove", fen, resolve, reject });
    });
  }

  /** Evaluate a position: returns bestMove + score. */
  async evaluate(fen: string, depth = 12): Promise<EvalResult> {
    if (!this.worker || !this.isReady) {
      throw new Error("Stockfish not initialized. Call init() first.");
    }
    return new Promise<EvalResult>((resolve, reject) => {
      this.enqueue({ type: "evaluate", fen, depth, resolve, reject });
    });
  }

  /** Stop any ongoing search and clear the queue. */
  stop(): void {
    this.queue = [];
    if (this.current) {
      this.current.reject(new Error("Stockfish stopped"));
      this.current = null;
    }
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.send("stop");
  }

  async reinit(): Promise<void> {
    this.destroy();
    this._isDegraded = false;
    return this.init();
  }

  destroy(): void {
    this.stop();
    this.worker?.terminate();
    this.worker = null;
    this.isReady = false;
  }
}
