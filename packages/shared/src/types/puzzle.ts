/** Client-facing puzzle data returned by API */
export interface PuzzleData {
  id: string;
  fen: string;
  moves: string[];       // UCI moves array (first move = setup, rest = solution)
  rating: number;
  themes: string[];
}

/** Sent from client after solving/failing a puzzle */
export interface PuzzleAttemptPayload {
  puzzleId: string;
  success: boolean;
  timeMs: number;
}

/** User's puzzle rating state */
export interface PuzzleRatingData {
  rating: number;
  rd: number;
  puzzlesSolved: number;
  puzzlesFailed: number;
  currentStreak: number;
  bestStreak: number;
}

/** Status during an active puzzle attempt */
export type PuzzleSolveStatus =
  | "loading"
  | "playing"
  | "success"
  | "failed"
  | "viewing";
