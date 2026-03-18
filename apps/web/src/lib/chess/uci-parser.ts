import type { EngineScore, PVLine } from "@blitzchill/shared";

/**
 * Parse a UCI "info" line into a PVLine, or null if the line lacks required fields.
 *
 * Example input:
 *   "info depth 20 seldepth 28 multipv 1 score cp 35 nodes 1234 pv e2e4 e7e5 g1f3"
 *   "info depth 15 multipv 2 score mate 3 pv d1h5 f7f6 h5f7"
 */
export function parseInfoLine(line: string): PVLine | null {
  if (!line.startsWith("info ")) return null;

  const tokens = line.split(/\s+/);

  const depth = extractInt(tokens, "depth");
  const multipv = extractInt(tokens, "multipv");
  const score = extractScore(tokens);
  const moves = extractPV(tokens);

  if (depth === null || score === null) return null;

  return {
    pvIndex: multipv ?? 1,
    depth,
    score,
    moves,
  };
}

/**
 * Parse a UCI "bestmove" line.
 * Returns the best move in UCI notation, or null.
 *
 * Example: "bestmove e2e4 ponder e7e5" → "e2e4"
 */
export function parseBestMove(line: string): string | null {
  if (!line.startsWith("bestmove")) return null;
  const parts = line.split(/\s+/);
  return parts[1] ?? null;
}

function extractInt(tokens: string[], key: string): number | null {
  const idx = tokens.indexOf(key);
  if (idx === -1 || idx + 1 >= tokens.length) return null;
  const val = parseInt(tokens[idx + 1]!, 10);
  return isNaN(val) ? null : val;
}

function extractScore(tokens: string[]): EngineScore | null {
  const scoreIdx = tokens.indexOf("score");
  if (scoreIdx === -1 || scoreIdx + 2 >= tokens.length) return null;

  const type = tokens[scoreIdx + 1];
  const value = parseInt(tokens[scoreIdx + 2]!, 10);

  if (isNaN(value)) return null;

  if (type === "cp") return { type: "cp", value };
  if (type === "mate") return { type: "mate", value };

  return null;
}

function extractPV(tokens: string[]): string[] {
  const pvIdx = tokens.indexOf("pv");
  if (pvIdx === -1) return [];

  // Everything after "pv" until end or next keyword-like token
  const moves: string[] = [];
  for (let i = pvIdx + 1; i < tokens.length; i++) {
    const token = tokens[i]!;
    // UCI moves are 4-5 chars: e2e4, e7e8q
    if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(token)) {
      moves.push(token);
    } else {
      break;
    }
  }
  return moves;
}
