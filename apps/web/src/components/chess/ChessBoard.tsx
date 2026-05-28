"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Chessboard } from "react-chessboard";
import { useGameStore } from "@/stores/game-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { playSound } from "@/lib/sounds/sound-manager";
import type { MoveData } from "@blitzchill/shared";

interface ChessBoardProps {
  onMove: (move: MoveData) => boolean;
  getLegalMoves: (square: string) => string[];
  disabled?: boolean;
  hintArrow?: { from: string; to: string } | null;
  onIllegalMove?: (reason: string) => void;
  getIllegalMoveReason?: (move: MoveData) => string;
  displayFen?: string;
}

export default function ChessBoard({
  onMove,
  getLegalMoves,
  disabled = false,
  hintArrow = null,
  onIllegalMove,
  getIllegalMoveReason,
  displayFen,
}: ChessBoardProps) {
  const storeFen = useGameStore((s) => s.fen);
  const fen = displayFen ?? storeFen;
  const boardOrientation = useGameStore((s) => s.boardOrientation);
  const lastMove = useGameStore((s) => s.lastMove);
  const isCheck = useGameStore((s) => s.isCheck);
  const turn = useGameStore((s) => s.turn);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const selectedSquare = useGameStore((s) => s.selectedSquare);
  const setSelectedSquare = useGameStore((s) => s.setSelectedSquare);
  const boardCoordinates = usePreferencesStore((s) => s.boardCoordinates);
  const pieceAnimation = usePreferencesStore((s) => s.pieceAnimation);

  const [legalTargets, setLegalTargets] = useState<string[]>([]);
  const [shaking, setShaking] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [boardReady, setBoardReady] = useState(false);

  // Wait for container to mount before rendering the board
  useEffect(() => {
    if (containerRef.current) {
      setBoardReady(true);
    }
  }, []);

  const triggerShake = useCallback(() => {
    setShaking(true);
    playSound("illegal");
    setTimeout(() => setShaking(false), 300);
  }, []);

  // Find king square for check highlight
  const kingInCheck = useMemo(() => {
    if (!isCheck) return null;
    const rows = fen.split(" ")[0]?.split("/") ?? [];
    const king = turn === "w" ? "K" : "k";
    for (let r = 0; r < 8; r++) {
      let col = 0;
      for (const ch of rows[r] ?? "") {
        if (ch >= "1" && ch <= "8") {
          col += parseInt(ch);
        } else {
          if (ch === king) {
            const file = String.fromCharCode(97 + col);
            const rank = 8 - r;
            return `${file}${rank}`;
          }
          col++;
        }
      }
    }
    return null;
  }, [fen, isCheck, turn]);

  // Custom square styles
  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};

    // Last move highlight
    if (lastMove) {
      styles[lastMove.from] = { backgroundColor: "rgba(255, 255, 0, 0.3)" };
      styles[lastMove.to] = { backgroundColor: "rgba(255, 255, 0, 0.4)" };
    }

    // Selected square
    if (selectedSquare) {
      styles[selectedSquare] = { backgroundColor: "rgba(20, 85, 200, 0.5)" };
    }

    // Legal move targets (dots)
    for (const sq of legalTargets) {
      styles[sq] = {
        ...styles[sq],
        background:
          styles[sq]?.backgroundColor
            ? `radial-gradient(circle, rgba(0,0,0,0.3) 25%, transparent 25%), ${styles[sq].backgroundColor}`
            : "radial-gradient(circle, rgba(0,0,0,0.2) 25%, transparent 25%)",
        backgroundSize: "100% 100%",
        backgroundPosition: "center",
      };
    }

    // King in check — red highlight with pulse animation
    if (kingInCheck) {
      styles[kingInCheck] = {
        ...styles[kingInCheck],
        backgroundColor: "rgba(255, 0, 0, 0.5)",
        borderRadius: "50%",
        animation: "check-pulse 0.8s ease-in-out 2",
      };
    }

    return styles;
  }, [lastMove, selectedSquare, legalTargets, kingInCheck]);

  // Tap-to-move: tap a piece to select, tap a target to move
  const handleSquareClick = useCallback(
    ({ square }: { piece: unknown; square: string }) => {
      if (disabled || isGameOver) return;

      if (selectedSquare) {
        // Try to move to clicked square
        const moveAttempt = { from: selectedSquare, to: square };
        const success = onMove(moveAttempt);
        if (!success) {
          // If clicked on own piece, select that instead
          const moves = getLegalMoves(square);
          if (moves.length > 0) {
            setSelectedSquare(square);
            setLegalTargets(moves);
            return;
          }
          // Illegal move — shake
          if (legalTargets.includes(square)) {
            triggerShake();
            if (getIllegalMoveReason) {
              const reason = getIllegalMoveReason(moveAttempt);
              onIllegalMove?.(reason);
            }
          }
        }
        setSelectedSquare(null);
        setLegalTargets([]);
      } else {
        // Select piece
        const moves = getLegalMoves(square);
        if (moves.length > 0) {
          setSelectedSquare(square);
          setLegalTargets(moves);
        }
      }
    },
    [selectedSquare, onMove, getLegalMoves, disabled, isGameOver, setSelectedSquare, legalTargets, triggerShake]
  );

  // Drag-and-drop — delegates promotion detection to onMove (SoloPage.handleMove)
  const handlePieceDrop = useCallback(
    ({ sourceSquare, targetSquare }: {
      piece: unknown;
      sourceSquare: string;
      targetSquare: string | null;
    }): boolean => {
      if (disabled || isGameOver || !targetSquare) return false;

      // Let the parent (handleMove) detect promotion and show the dialog
      const success = onMove({ from: sourceSquare, to: targetSquare });

      setSelectedSquare(null);
      setLegalTargets([]);
      return success;
    },
    [onMove, disabled, isGameOver, setSelectedSquare, setLegalTargets]
  );

  const handlePieceDrag = useCallback(
    ({ square }: { piece: unknown; square: string | null }) => {
      if (!square) return;
      const moves = getLegalMoves(square);
      setSelectedSquare(square);
      setLegalTargets(moves);
    },
    [getLegalMoves, setSelectedSquare, setLegalTargets]
  );

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-[min(100vw,80vh)] aspect-square mx-auto touch-none ${shaking ? "animate-shake" : ""}`}
    >
      {boardReady && (
        <Chessboard
          options={{
            id: "blitzchill-board",
            position: fen,
            boardOrientation,
            onPieceDrop: handlePieceDrop,
            onSquareClick: handleSquareClick,
            onPieceDrag: handlePieceDrag,
            squareStyles,
            boardStyle: {
              borderRadius: "4px",
              boxShadow: "0 4px 24px rgba(0, 0, 0, 0.3)",
            },
            darkSquareStyle: { backgroundColor: "var(--chess-dark, #779952)" },
            lightSquareStyle: { backgroundColor: "var(--chess-light, #edeed1)" },
            showNotation: boardCoordinates,
            animationDurationInMs: pieceAnimation ? 150 : 0,
            allowDragging: !disabled && !isGameOver,
            arrows: hintArrow ? [{ startSquare: hintArrow.from, endSquare: hintArrow.to, color: "rgba(0, 200, 100, 0.6)" }] : [],
          }}
        />
      )}
    </div>
  );
}
