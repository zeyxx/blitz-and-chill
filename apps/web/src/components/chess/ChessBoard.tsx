"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Chessboard } from "react-chessboard";
import { useGameStore } from "@/stores/game-store";
import type { MoveData } from "@blitzchill/shared";

interface ChessBoardProps {
  onMove: (move: MoveData) => boolean;
  getLegalMoves: (square: string) => string[];
  disabled?: boolean;
}

export default function ChessBoard({
  onMove,
  getLegalMoves,
  disabled = false,
}: ChessBoardProps) {
  const fen = useGameStore((s) => s.fen);
  const boardOrientation = useGameStore((s) => s.boardOrientation);
  const lastMove = useGameStore((s) => s.lastMove);
  const isCheck = useGameStore((s) => s.isCheck);
  const turn = useGameStore((s) => s.turn);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const selectedSquare = useGameStore((s) => s.selectedSquare);
  const setSelectedSquare = useGameStore((s) => s.setSelectedSquare);

  const [legalTargets, setLegalTargets] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [boardSize, setBoardSize] = useState<number>(0);

  // Responsive board sizing via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    const observer = new ResizeObserver((entries) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const entry = entries[0];
        if (entry) {
          const { width, height } = entry.contentRect;
          setBoardSize(Math.floor(Math.min(width, height)));
        }
      }, 100);
    });

    observer.observe(el);
    // Initial measurement
    const { width, height } = el.getBoundingClientRect();
    setBoardSize(Math.floor(Math.min(width, height)));

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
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

    // King in check
    if (kingInCheck) {
      styles[kingInCheck] = {
        ...styles[kingInCheck],
        backgroundColor: "rgba(255, 0, 0, 0.5)",
        borderRadius: "50%",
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
        const success = onMove({ from: selectedSquare, to: square });
        if (!success) {
          // If clicked on own piece, select that instead
          const moves = getLegalMoves(square);
          if (moves.length > 0) {
            setSelectedSquare(square);
            setLegalTargets(moves);
            return;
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
    [selectedSquare, onMove, getLegalMoves, disabled, isGameOver, setSelectedSquare]
  );

  // Drag-and-drop
  const handlePieceDrop = useCallback(
    ({ sourceSquare, targetSquare, piece }: {
      piece: { pieceType: string };
      sourceSquare: string;
      targetSquare: string | null;
    }): boolean => {
      if (disabled || isGameOver || !targetSquare) return false;

      // Detect promotion
      const pieceType = piece.pieceType ?? "";
      const isWhitePawn = pieceType === "wP" || pieceType === "P";
      const isBlackPawn = pieceType === "bP" || pieceType === "p";
      const isPromotion =
        (isWhitePawn && targetSquare[1] === "8") ||
        (isBlackPawn && targetSquare[1] === "1");

      const success = onMove({
        from: sourceSquare,
        to: targetSquare,
        promotion: isPromotion ? "q" : undefined,
      });

      setSelectedSquare(null);
      setLegalTargets([]);
      return success;
    },
    [onMove, disabled, isGameOver, setSelectedSquare]
  );

  const handlePieceDrag = useCallback(
    ({ square }: { piece: unknown; square: string | null }) => {
      if (!square) return;
      const moves = getLegalMoves(square);
      setSelectedSquare(square);
      setLegalTargets(moves);
    },
    [getLegalMoves, setSelectedSquare]
  );

  return (
    <div
      ref={containerRef}
      className="w-full max-w-[min(100vw,80vh)] aspect-square mx-auto touch-none"
    >
      {boardSize > 0 && (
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
            animationDurationInMs: 150,
            allowDragging: !disabled && !isGameOver,
          }}
        />
      )}
    </div>
  );
}
