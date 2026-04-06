import type { AnalysisConfig, PositionEval, PVLine, AnalysisProgress } from "@blitzchill/shared";
import { parseInfoLine, parseBestMove } from "./uci-parser";

type ProgressCallback = (progress: AnalysisProgress) => void;
type PositionCallback = (eval_: PositionEval) => void;

const POSITION_TIMEOUT_MS = 30_000;
const INIT_TIMEOUT_MS = 10_000;

/**
 * Manages a Stockfish Web Worker for post-game analysis.
 * Separate from StockfishManager (solo play) — uses MultiPV and streams info lines.
 * Uses multi-threading when crossOriginIsolated is available.
 */
export class AnalysisManager {
  private worker: Worker | null = null;
  private isReady = false;
  private cancelled = false;

  /** Initialize the Stockfish worker and wait for UCI ready. */
  async init(): Promise<void> {
    if (this.worker) return;

    return new Promise<void>((resolve, reject) => {
      try {
        this.worker = new Worker("/stockfish/stockfish.js");

        const timer = setTimeout(() => {
          this.destroy();
          reject(new Error("Stockfish init timed out"));
        }, INIT_TIMEOUT_MS);

        this.worker.onmessage = (e: MessageEvent<string>) => {
          const line = typeof e.data === "string" ? e.data : String(e.data);
          if (line === "uciok") {
            clearTimeout(timer);
            this.isReady = true;
            this.configureThreads();
            resolve();
          }
        };

        this.worker.onerror = (err) => {
          clearTimeout(timer);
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

  /**
   * Analyze a single position at the given config.
   * Resolves with the final PV lines once bestmove is received.
   */
  analyzePosition(fen: string, config: AnalysisConfig): Promise<PVLine[]> {
    if (!this.worker || !this.isReady) {
      return Promise.reject(new Error("AnalysisManager not initialized"));
    }

    return new Promise<PVLine[]>((resolve, reject) => {
      const lines = new Map<number, PVLine>();

      const timer = setTimeout(() => {
        this.send("stop");
        reject(new Error("Analysis timed out"));
      }, POSITION_TIMEOUT_MS);

      this.worker!.onmessage = (e: MessageEvent<string>) => {
        if (this.cancelled) {
          clearTimeout(timer);
          return;
        }

        const raw = typeof e.data === "string" ? e.data : String(e.data);

        const pvLine = parseInfoLine(raw);
        if (pvLine && pvLine.depth <= config.depth) {
          // Keep highest depth per multipv index
          const existing = lines.get(pvLine.pvIndex);
          if (!existing || pvLine.depth >= existing.depth) {
            lines.set(pvLine.pvIndex, pvLine);
          }
        }

        if (parseBestMove(raw) !== null) {
          clearTimeout(timer);
          // Sort by pvIndex and return
          const sorted = Array.from(lines.values()).sort((a, b) => a.pvIndex - b.pvIndex);
          resolve(sorted);
        }
      };

      this.send(`setoption name MultiPV value ${config.multiPV}`);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${config.depth}`);
    });
  }

  /**
   * Analyze an entire game (all positions) sequentially.
   *
   * @param fens - Array of FENs (index 0 = start position, 1 = after first move, etc.)
   * @param config - Analysis depth/multiPV config
   * @param onProgress - Called after each position is analyzed
   * @param onPosition - Called with the eval for each completed position
   */
  async analyzeGame(
    fens: string[],
    config: AnalysisConfig,
    onProgress?: ProgressCallback,
    onPosition?: PositionCallback
  ): Promise<PositionEval[]> {
    if (!this.worker || !this.isReady) {
      throw new Error("AnalysisManager not initialized");
    }

    this.cancelled = false;
    const results: PositionEval[] = [];

    for (let i = 0; i < fens.length; i++) {
      if (this.cancelled) break;

      onProgress?.({ total: fens.length, current: i, currentDepth: 0 });

      try {
        const lines = await this.analyzePosition(fens[i]!, config);

        const posEval: PositionEval = {
          fen: fens[i]!,
          moveIndex: i - 1, // -1 for start position, 0 for after first move, etc.
          depth: config.depth,
          lines,
        };

        results.push(posEval);
        onPosition?.(posEval);
      } catch {
        // Skip positions that timeout, continue with next
      }
    }

    onProgress?.({ total: fens.length, current: fens.length, currentDepth: config.depth });
    return results;
  }

  /** Cancel an ongoing analysis. */
  cancel(): void {
    this.cancelled = true;
    this.send("stop");
  }

  /** Destroy the worker and clean up. */
  destroy(): void {
    this.cancel();
    this.worker?.terminate();
    this.worker = null;
    this.isReady = false;
  }
}
