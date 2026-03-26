import type {
  EngineScore,
  MoveClassification,
  MoveAnalysis,
  PositionEval,
  MoveRecord,
  GameAccuracy,
} from "@blitzchill/shared";

/** Large value representing forced mate for CP comparison */
const MATE_CP = 100_000;

/**
 * Convert an EngineScore to a normalized centipawn value.
 * Mate scores are mapped to large values (positive = white winning).
 */
export function scoreToCP(score: EngineScore): number {
  if (score.type === "cp") return score.value;
  // mate in N > 0 means the side to move will mate → very positive
  // mate in N < 0 means the side to move gets mated → very negative
  return score.value > 0 ? MATE_CP - score.value : -MATE_CP - score.value;
}

/**
 * Compute the centipawn loss from the side-to-move's perspective.
 * Both scores should already be from white's perspective.
 *
 * @param evalBefore - Eval of the position before the move (white-relative)
 * @param evalAfter - Eval of the position after the move (white-relative)
 * @param isWhiteMove - Whether white made the move
 * @returns CP loss (always >= 0)
 */
export function computeCPLoss(
  evalBefore: EngineScore,
  evalAfter: EngineScore,
  isWhiteMove: boolean
): number {
  const cpBefore = scoreToCP(evalBefore);
  const cpAfter = scoreToCP(evalAfter);

  // For white: loss = before - after (if white had +100 and now has +50, lost 50cp)
  // For black: loss = after - before (if eval was -100 and now is -50, black lost 50cp)
  const loss = isWhiteMove ? cpBefore - cpAfter : cpAfter - cpBefore;

  return Math.max(0, loss);
}

/**
 * Classify a move based on centipawn loss and whether it was the engine's top choice.
 */
export function classifyMove(cpLoss: number, isTopEngine: boolean): MoveClassification {
  if (cpLoss === 0 && !isTopEngine) return "brilliant";
  if (cpLoss === 0 && isTopEngine) return "best";
  if (cpLoss <= 10) return "excellent";
  if (cpLoss <= 30) return "good";
  if (cpLoss <= 80) return "inaccuracy";
  if (cpLoss <= 200) return "mistake";
  return "blunder";
}

/**
 * Normalize an engine score to white's perspective.
 * Engine scores are always from the side-to-move's perspective.
 *
 * @param score - Score from the engine (side-to-move perspective)
 * @param isWhiteToMove - Whether white is to move in the position being evaluated
 */
export function normalizeToWhite(score: EngineScore, isWhiteToMove: boolean): EngineScore {
  if (isWhiteToMove) return score;
  // Flip for black's perspective
  return { type: score.type, value: -score.value };
}

/**
 * Build a UCI move string from a MoveRecord's from/to/promotion fields.
 * e.g. from="e2", to="e4" → "e2e4"; from="e7", to="e8", san="e8=Q" → "e7e8q"
 */
export function moveToUCI(move: MoveRecord): string {
  const promo = move.san.includes("=")
    ? move.san.slice(move.san.indexOf("=") + 1, move.san.indexOf("=") + 2).toLowerCase()
    : "";
  return `${move.from}${move.to}${promo}`;
}

/**
 * Compute accuracy % from move analyses.
 * Uses the standard formula: 103.1668 * exp(-0.04354 * ACPL) - 3.1668
 * where ACPL = average centipawn loss for a player's moves.
 * Returns per-player accuracy (0-100).
 */
export function computeAccuracy(analyses: MoveAnalysis[]): GameAccuracy {
  const whiteMoves = analyses.filter((_, i) => analyses[i]!.moveIndex % 2 === 0);
  const blackMoves = analyses.filter((_, i) => analyses[i]!.moveIndex % 2 !== 0);

  const avgCPL = (moves: MoveAnalysis[]): number => {
    if (moves.length === 0) return 0;
    const total = moves.reduce((sum, m) => sum + m.cpLoss, 0);
    return total / moves.length;
  };

  const acplToAccuracy = (acpl: number): number => {
    const raw = 103.1668 * Math.exp(-0.04354 * acpl) - 3.1668;
    return Math.round(Math.max(0, Math.min(100, raw)) * 10) / 10;
  };

  return {
    white: acplToAccuracy(avgCPL(whiteMoves)),
    black: acplToAccuracy(avgCPL(blackMoves)),
  };
}

/**
 * Classify all moves in a game given position evaluations.
 *
 * @param moves - The game's move list
 * @param positionEvals - Evaluations for each position (index 0 = start, 1 = after move 0, etc.)
 * @returns Analysis for each move
 */
export function classifyAllMoves(
  moves: MoveRecord[],
  positionEvals: PositionEval[]
): MoveAnalysis[] {
  // Build lookup map for O(1) access instead of .find() per move
  const evalByIndex = new Map<number, PositionEval>();
  for (const pe of positionEvals) {
    evalByIndex.set(pe.moveIndex, pe);
  }

  const analyses: MoveAnalysis[] = [];

  for (let i = 0; i < moves.length; i++) {
    const evalBeforePos = evalByIndex.get(i - 1);
    const evalAfterPos = evalByIndex.get(i);

    if (!evalBeforePos || !evalAfterPos) continue;

    const bestLineBefore = evalBeforePos.lines[0];
    const bestLineAfter = evalAfterPos.lines[0];

    if (!bestLineBefore || !bestLineAfter) continue;

    const isWhiteMove = i % 2 === 0;

    // Normalize scores to white's perspective
    const evalBeforeWhite = normalizeToWhite(bestLineBefore.score, isWhiteMove);
    const evalAfterWhite = normalizeToWhite(bestLineAfter.score, !isWhiteMove);

    const cpLoss = computeCPLoss(evalBeforeWhite, evalAfterWhite, isWhiteMove);

    // Compare the played UCI move to the engine's best move
    const bestMoveUCI = bestLineBefore.moves[0] ?? "";
    const playedUCI = moveToUCI(moves[i]!);
    const isTopEngine = playedUCI === bestMoveUCI;

    const classification = classifyMove(cpLoss, isTopEngine);

    analyses.push({
      moveIndex: i,
      san: moves[i]!.san,
      evalBefore: evalBeforeWhite,
      evalAfter: evalAfterWhite,
      cpLoss,
      classification,
      bestMove: bestMoveUCI,
      isTopEngine,
    });
  }

  return analyses;
}
