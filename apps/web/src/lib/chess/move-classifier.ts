import type {
  EngineScore,
  MoveClassification,
  MoveAnalysis,
  PositionEval,
  MoveRecord,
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
  const analyses: MoveAnalysis[] = [];

  for (let i = 0; i < moves.length; i++) {
    const evalBeforePos = positionEvals.find((e) => e.moveIndex === i - 1);
    const evalAfterPos = positionEvals.find((e) => e.moveIndex === i);

    if (!evalBeforePos || !evalAfterPos) continue;

    const bestLineBefore = evalBeforePos.lines[0];
    const bestLineAfter = evalAfterPos.lines[0];

    if (!bestLineBefore || !bestLineAfter) continue;

    const isWhiteMove = i % 2 === 0;

    // Normalize scores to white's perspective
    // evalBefore: position before this move, where the current side is to move
    const evalBeforeWhite = normalizeToWhite(bestLineBefore.score, isWhiteMove);
    // evalAfter: position after this move, where the OPPONENT is to move
    const evalAfterWhite = normalizeToWhite(bestLineAfter.score, !isWhiteMove);

    const cpLoss = computeCPLoss(evalBeforeWhite, evalAfterWhite, isWhiteMove);

    // Check if the played move matches the engine's top line
    const bestMoveUCI = bestLineBefore.moves[0] ?? "";
    // We compare UCI moves — from the "before" position's best line
    // The move played is moves[i], but we only have SAN. So we check if cpLoss is 0.
    const isTopEngine = cpLoss === 0;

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
