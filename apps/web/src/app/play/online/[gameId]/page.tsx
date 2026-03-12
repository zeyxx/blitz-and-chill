"use client";

import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import ChessBoard from "@/components/chess/ChessBoard";
import ChessClock from "@/components/chess/ChessClock";
import MoveHistory from "@/components/chess/MoveHistory";
import PromotionDialog from "@/components/chess/PromotionDialog";
import { useOnlineGame } from "@/hooks/useOnlineGame";
import { useGameStore } from "@/stores/game-store";
import type { MoveData } from "@blitzchill/shared";
import { useEffect } from "react";

export default function OnlineGamePage() {
  const params = useParams<{ gameId: string }>();
  const gameId = params.gameId;

  const {
    game,
    playerColor,
    isConnected,
    isWaiting,
    isActive,
    isOver,
    opponentDisconnected,
    drawOffered,
    error,
    makeMove: serverMakeMove,
    resign,
    offerDraw,
    acceptDraw,
    declineDraw,
  } = useOnlineGame(gameId);

  // Sync server state → Zustand store for components that read from it
  const updateFromEngine = useGameStore((s) => s.updateFromEngine);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setMode = useGameStore((s) => s.setMode);
  const setShowGameOver = useGameStore((s) => s.setShowGameOver);

  useEffect(() => { setMode("online"); }, [setMode]);

  useEffect(() => {
    if (playerColor) setPlayerColor(playerColor);
  }, [playerColor, setPlayerColor]);

  useEffect(() => {
    if (!game) return;
    updateFromEngine({
      fen: game.fen,
      turn: game.turn,
      isCheck: false, // TODO: derive from FEN
      isGameOver: game.status === "completed" || game.status === "abandoned",
      result: game.result,
      endReason: game.endReason,
      moves: game.moves,
      captured: { w: [], b: [] }, // TODO: compute from moves
      lastMove: game.moves.length > 0
        ? { from: game.moves[game.moves.length - 1]!.from, to: game.moves[game.moves.length - 1]!.to }
        : null,
    });
  }, [game, updateFromEngine]);

  // Promotion state
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);

  // Move handler — optimistic local + server validation
  const handleMove = useCallback(
    (move: MoveData): boolean => {
      if (move.promotion) {
        serverMakeMove(move);
        return true;
      }

      // Check if this is a promotion (pawn reaching last rank)
      const fromRank = move.from[1];
      const toRank = move.to[1];
      const isPawnPromotion =
        (playerColor === "w" && fromRank === "7" && toRank === "8") ||
        (playerColor === "b" && fromRank === "2" && toRank === "1");

      if (isPawnPromotion) {
        setPendingPromotion({ from: move.from, to: move.to });
        return false;
      }

      serverMakeMove(move);
      return true;
    },
    [serverMakeMove, playerColor]
  );

  const handlePromotionSelect = useCallback(
    (piece: "q" | "r" | "b" | "n") => {
      if (pendingPromotion) {
        serverMakeMove({ ...pendingPromotion, promotion: piece });
        setPendingPromotion(null);
      }
    },
    [pendingPromotion, serverMakeMove]
  );

  const getLegalMoves = useCallback((_square: string): string[] => {
    // For online, we allow any move and let the server validate
    // TODO: local validation with chess.js for move hints
    return [];
  }, []);

  // --- Render ---

  if (error) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="bg-card rounded-xl p-8 border border-card-border text-center space-y-4">
          <h2 className="text-xl font-bold text-danger">Error</h2>
          <p className="text-muted">{error}</p>
          <a
            href="/"
            className="inline-block px-6 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors"
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="text-accent animate-pulse text-lg">Connecting...</div>
        </div>
      </div>
    );
  }

  if (isWaiting) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="bg-card rounded-xl p-8 border border-card-border text-center space-y-4 max-w-md">
          <h2 className="text-xl font-bold text-foreground">En attente d'un adversaire</h2>
          <p className="text-muted text-sm">
            Partagez ce lien pour inviter quelqu'un :
          </p>
          <div className="bg-background rounded-lg p-3 font-mono text-sm text-accent break-all select-all">
            {typeof window !== "undefined" ? window.location.href : ""}
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
            }}
            className="px-6 py-2.5 bg-accent text-accent-foreground rounded-lg font-medium transition-colors hover:opacity-90"
          >
            Copier le lien
          </button>
          {game?.config.timeControl && (
            <p className="text-xs text-muted">
              {game.config.timeControl.label} — {game.config.timeControl.preset}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!game) return null;

  const isPlayerTurn = game.turn === playerColor;
  const boardDisabled = !isPlayerTurn || isOver || pendingPromotion !== null;
  const topSide = playerColor === "w" ? "b" : "w";
  const bottomSide = playerColor === "w" ? "w" : "b";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row gap-4 p-4 max-w-6xl mx-auto">
      {/* Board column with clocks */}
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        {/* Opponent clock (top) */}
        <div className="w-full max-w-[min(100vw,80vh)]">
          <ChessClock
            timeMs={topSide === "w" ? game.clock.whiteMs : game.clock.blackMs}
            isActive={game.clock.activeColor === topSide}
            label={topSide === "w"
              ? (game.white?.username ?? "White")
              : (game.black?.username ?? "Black")}
            side="top"
          />
        </div>

        <ChessBoard
          onMove={handleMove}
          getLegalMoves={getLegalMoves}
          disabled={boardDisabled}
        />

        {/* Player clock (bottom) */}
        <div className="w-full max-w-[min(100vw,80vh)]">
          <ChessClock
            timeMs={bottomSide === "w" ? game.clock.whiteMs : game.clock.blackMs}
            isActive={game.clock.activeColor === bottomSide}
            label={bottomSide === "w"
              ? (game.white?.username ?? "White")
              : (game.black?.username ?? "Black")}
            side="bottom"
          />
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        {/* Status bar */}
        <div className="bg-card rounded-xl p-4 border border-card-border">
          <div className="text-center space-y-2">
            {opponentDisconnected && (
              <div className="text-warning text-sm animate-pulse">
                Adversaire déconnecté...
              </div>
            )}
            {drawOffered && (
              <div className="space-y-2">
                <p className="text-sm text-muted">Votre adversaire propose la nulle</p>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={acceptDraw}
                    className="px-4 py-1.5 bg-success hover:bg-success-hover text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    Accepter
                  </button>
                  <button
                    onClick={declineDraw}
                    className="px-4 py-1.5 bg-card-border hover:bg-muted/30 text-foreground rounded-lg text-sm font-medium transition-colors"
                  >
                    Refuser
                  </button>
                </div>
              </div>
            )}
            {isOver && (
              <div>
                <div className={`text-lg font-bold ${
                  game.result === "draw"
                    ? "text-warning"
                    : (game.result === "white_win" && playerColor === "w") ||
                      (game.result === "black_win" && playerColor === "b")
                      ? "text-success"
                      : "text-danger"
                }`}>
                  {game.result === "draw"
                    ? "Nulle"
                    : (game.result === "white_win" && playerColor === "w") ||
                      (game.result === "black_win" && playerColor === "b")
                      ? "Victoire !"
                      : "Défaite"}
                </div>
                <div className="text-sm text-muted">
                  {game.endReason?.replace(/_/g, " ")}
                </div>
              </div>
            )}
            {isActive && !drawOffered && !opponentDisconnected && (
              <div className="flex items-center justify-center gap-2">
                <div
                  className={`w-3 h-3 rounded-full border border-card-border ${
                    game.turn === "w" ? "bg-foreground" : "bg-card"
                  }`}
                />
                <span className="text-sm text-foreground">
                  {isPlayerTurn ? "Votre tour" : "Tour de l'adversaire"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Move history */}
        <div className="bg-card rounded-xl p-4 border border-card-border flex-1">
          <h3 className="text-sm font-medium text-muted mb-2">Coups</h3>
          <MoveHistory />
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <a
            href="/"
            className="flex-1 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors text-sm text-center"
          >
            Nouvelle partie
          </a>
          {isActive && (
            <>
              <button
                onClick={offerDraw}
                className="py-2.5 px-4 bg-card hover:opacity-80 text-muted rounded-lg font-medium transition-colors text-sm border border-card-border"
                title="Proposer la nulle"
              >
                ½
              </button>
              <button
                onClick={resign}
                className="py-2.5 px-4 bg-danger-muted hover:bg-danger/20 text-danger rounded-lg font-medium transition-colors text-sm"
              >
                Abandonner
              </button>
            </>
          )}
        </div>
      </div>

      {/* Promotion dialog */}
      <PromotionDialog
        isOpen={pendingPromotion !== null}
        color={playerColor ?? "w"}
        onSelect={handlePromotionSelect}
        onCancel={() => setPendingPromotion(null)}
      />
    </div>
  );
}
