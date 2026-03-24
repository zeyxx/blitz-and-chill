"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import ChessBoard from "@/components/chess/ChessBoard";
import ChessClock from "@/components/chess/ChessClock";
import MoveHistory from "@/components/chess/MoveHistory";
import PromotionDialog from "@/components/chess/PromotionDialog";
import DisconnectBanner from "@/components/chess/DisconnectBanner";
import ChatPanel from "@/components/chess/ChatPanel";
import ReviewBoard from "@/components/chess/ReviewBoard";
import { useOnlineGame } from "@/hooks/useOnlineGame";
import { useGameStore } from "@/stores/game-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { createChessInstance } from "@blitzchill/shared";
import type { MoveData, PieceColor } from "@blitzchill/shared";
import type { Square as ChessSquare } from "chess.js";

/** Compute captured pieces from move history by replaying the game. */
function computeCaptured(moves: { from: string; to: string; promotion?: string }[]): { w: string[]; b: string[] } {
  try {
    const chess = createChessInstance();
    const captured: { w: string[]; b: string[] } = { w: [], b: [] };
    for (const m of moves) {
      const result = chess.move({ from: m.from, to: m.to, promotion: m.promotion as "q" | "r" | "b" | "n" | undefined });
      if (result && result.captured) {
        const capturingColor = result.color as PieceColor;
        if (capturingColor === "w") {
          captured.b.push(result.captured);
        } else {
          captured.w.push(result.captured);
        }
      }
    }
    return captured;
  } catch {
    return { w: [], b: [] };
  }
}

export default function OnlineGamePage() {
  const params = useParams<{ gameId: string }>();
  const gameId = params.gameId;
  const t = useTranslations();

  const {
    game,
    playerColor,
    isConnected,
    isWaiting,
    isActive,
    isOver,
    isCheck,
    opponentDisconnected,
    gracePeriodMs,
    drawOffered,
    drawOfferSent,
    error,
    ratingChange,
    socket,
    reconnectFailed,
    makeMove: serverMakeMove,
    resign,
    offerDraw,
    acceptDraw,
    declineDraw,
  } = useOnlineGame(gameId);

  const autoQueen = usePreferencesStore((s) => s.autoQueen);
  const confirmResignPref = usePreferencesStore((s) => s.confirmResign);

  // Resign confirmation state
  const [confirmingResign, setConfirmingResign] = useState(false);

  // Sound effects
  useSoundEffects();

  // Sync server state -> Zustand store for components that read from it
  const updateFromEngine = useGameStore((s) => s.updateFromEngine);
  const setPlayerColor = useGameStore((s) => s.setPlayerColor);
  const setMode = useGameStore((s) => s.setMode);

  useEffect(() => { setMode("online"); }, [setMode]);

  useEffect(() => {
    if (playerColor) setPlayerColor(playerColor);
  }, [playerColor, setPlayerColor]);

  const captured = useMemo(() => {
    if (!game?.moves.length) return { w: [], b: [] };
    return computeCaptured(game.moves);
  }, [game?.moves]);

  useEffect(() => {
    if (!game) return;
    updateFromEngine({
      fen: game.fen,
      turn: game.turn,
      isCheck,
      isGameOver: game.status === "completed" || game.status === "abandoned",
      result: game.result,
      endReason: game.endReason,
      moves: game.moves,
      captured,
      lastMove: game.moves.length > 0
        ? { from: game.moves[game.moves.length - 1]!.from, to: game.moves[game.moves.length - 1]!.to }
        : null,
    });
  }, [game, isCheck, captured, updateFromEngine]);

  // Review mode
  const [reviewMode, setReviewMode] = useState(false);

  // Promotion state
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
  } | null>(null);

  const handleMove = useCallback(
    (move: MoveData): boolean => {
      if (move.promotion) {
        serverMakeMove(move);
        return true;
      }

      if (game?.fen) {
        try {
          const chess = createChessInstance(game.fen);
          const piece = chess.get(move.from as ChessSquare);
          if (piece?.type === "p") {
            const toRank = move.to[1];
            const isPromo = (piece.color === "w" && toRank === "8") ||
                           (piece.color === "b" && toRank === "1");
            if (isPromo) {
              if (autoQueen) {
                serverMakeMove({ ...move, promotion: "q" });
                return true;
              }
              setPendingPromotion({ from: move.from, to: move.to });
              return false;
            }
          }
        } catch {
          // Fall through to normal move
        }
      }

      serverMakeMove(move);
      return true;
    },
    [serverMakeMove, game?.fen, autoQueen]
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

  const getLegalMoves = useCallback((square: string): string[] => {
    if (!game?.fen) return [];
    try {
      const chess = createChessInstance(game.fen);
      return chess
        .moves({ square: square as ChessSquare, verbose: true })
        .map((m) => m.to);
    } catch {
      return [];
    }
  }, [game?.fen]);

  // --- Render ---

  if (error) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="bg-card rounded-xl p-8 border border-card-border text-center space-y-4">
          <h2 className="text-xl font-bold text-danger">{t("game.error")}</h2>
          <p className="text-muted">{error}</p>
          <Link
            href="/"
            className="inline-block px-6 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors"
          >
            {t("game.backToHome")}
          </Link>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          {reconnectFailed ? (
            <>
              <div className="text-danger text-lg font-bold">{t("game.error")}</div>
              <p className="text-muted text-sm">{t("game.connectionFailed")}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-2.5 bg-accent text-accent-foreground rounded-lg font-medium transition-colors hover:opacity-90"
              >
                {t("game.retry")}
              </button>
            </>
          ) : (
            <div className="text-accent animate-pulse text-lg">{t("game.connecting")}</div>
          )}
        </div>
      </div>
    );
  }

  // Copy-to-clipboard feedback state
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
  }, []);

  if (isWaiting) {
    const url = typeof window !== "undefined" ? window.location.href : "";
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="bg-card rounded-xl p-6 sm:p-8 border border-card-border text-center space-y-4 max-w-md w-full">
          <h2 className="text-xl font-bold text-foreground">{t("online.waitingForOpponent")}</h2>
          <p className="text-muted text-sm">
            {t("online.shareLink")}
          </p>
          <div className="bg-background rounded-lg p-3 font-mono text-sm text-accent break-all select-all">
            {url}
          </div>
          <button
            onClick={handleCopy}
            className="px-6 py-2.5 bg-accent text-accent-foreground rounded-lg font-medium transition-colors hover:opacity-90"
          >
            {copied ? t("online.copied") : t("online.copyLink")}
          </button>
          {url && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <QRCodeSVG
                value={url}
                size={160}
                fgColor="var(--accent)"
                bgColor="var(--card)"
              />
              <p className="text-xs text-muted">{t("online.scanQR")}</p>
            </div>
          )}
          {game?.config.timeControl && (
            <p className="text-xs text-muted">
              {game.config.timeControl.label} — {game.config.timeControl.preset}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="text-accent animate-pulse text-lg">{t("game.loading")}</div>
      </div>
    );
  }

  const isSpectator = playerColor === null;
  const isPlayerTurn = game.turn === playerColor;
  const boardDisabled = isSpectator || !isPlayerTurn || isOver || pendingPromotion !== null;
  const topSide = playerColor === "w" ? "b" : "w";
  const bottomSide = playerColor === "w" ? "w" : "b";

  // Review mode
  if (reviewMode && isOver && game.moves.length > 0) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex flex-col gap-4 p-4 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">{t("review.title")}</h2>
          <button
            onClick={() => setReviewMode(false)}
            className="px-4 py-2 bg-card border border-card-border rounded-lg text-sm text-foreground hover:opacity-80"
          >
            {t("game.backToHome")}
          </button>
        </div>
        <ReviewBoard
          moves={game.moves}
          orientation={playerColor === "b" ? "black" : "white"}
          analysisEnabled
        />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row gap-4 p-4 max-w-6xl mx-auto overflow-x-hidden">
      {/* Board column with clocks */}
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        {/* Opponent clock (top) */}
        <div className="w-full max-w-[min(100vw,80vh)]">
          <ChessClock
            timeMs={topSide === "w" ? game.clock.whiteMs : game.clock.blackMs}
            isActive={game.clock.activeColor === topSide}
            label={topSide === "w"
              ? (game.white?.username ?? t("game.white"))
              : (game.black?.username ?? t("game.black"))}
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
              ? (game.white?.username ?? t("game.white"))
              : (game.black?.username ?? t("game.black"))}
            side="bottom"
          />
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        {/* Status bar */}
        <div className="bg-card rounded-xl p-4 border border-card-border">
          <div className="text-center space-y-2">
            {opponentDisconnected && gracePeriodMs > 0 && (
              <DisconnectBanner gracePeriodMs={gracePeriodMs} />
            )}
            {drawOffered && (
              <div className="space-y-2">
                <p className="text-sm text-muted">{t("game.drawOfferedToYou")}</p>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={acceptDraw}
                    className="px-4 py-1.5 bg-success hover:bg-success-hover text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    {t("game.acceptDraw")}
                  </button>
                  <button
                    onClick={declineDraw}
                    className="px-4 py-1.5 bg-card-border hover:bg-muted/30 text-foreground rounded-lg text-sm font-medium transition-colors"
                  >
                    {t("game.declineDraw")}
                  </button>
                </div>
              </div>
            )}
            {drawOfferSent && !drawOffered && (
              <div className="text-sm text-muted animate-pulse">
                {t("game.drawOfferSent")}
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
                    ? t("game.draw")
                    : (game.result === "white_win" && playerColor === "w") ||
                      (game.result === "black_win" && playerColor === "b")
                      ? t("game.youWon")
                      : t("game.youLost")}
                </div>
                <div className="text-sm text-muted">
                  {game.endReason ? t(`game.reason.${game.endReason}`) : ""}
                </div>
                {ratingChange !== null && (
                  <div className={`text-sm font-medium ${ratingChange >= 0 ? "text-success" : "text-danger"}`}>
                    {ratingChange >= 0 ? "+" : ""}{ratingChange} ELO
                  </div>
                )}
              </div>
            )}
            {isActive && !drawOffered && !drawOfferSent && !opponentDisconnected && (
              <div className="flex items-center justify-center gap-2">
                <div
                  className={`w-3 h-3 rounded-full border border-card-border ${
                    game.turn === "w" ? "bg-foreground" : "bg-card"
                  }`}
                />
                <span className="text-sm text-foreground">
                  {isSpectator
                    ? (game.turn === "w" ? t("game.whiteToMove") : t("game.blackToMove"))
                    : (isPlayerTurn ? t("game.yourTurn") : t("game.opponentTurn"))}
                </span>
              </div>
            )}
            {(game.spectatorCount ?? 0) > 0 && (
              <div className="text-xs text-muted">
                {t("game.spectators", { count: game.spectatorCount ?? 0 })}
              </div>
            )}
          </div>
        </div>

        {/* Move history */}
        <div className="bg-card rounded-xl p-4 border border-card-border flex-1">
          <h3 className="text-sm font-medium text-muted mb-2">{t("game.moves")}</h3>
          <MoveHistory />
        </div>

        {/* Chat */}
        <ChatPanel socket={socket} playerColor={playerColor} />

        {/* Actions */}
        <div className="flex gap-2">
          <Link
            href="/"
            className="flex-1 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors text-sm text-center"
          >
            {t("game.newGame")}
          </Link>
          {isOver && game.moves.length > 0 && (
            <button
              onClick={() => setReviewMode(true)}
              className="py-2.5 px-4 bg-accent/10 hover:bg-accent/20 text-accent rounded-lg font-medium transition-colors text-sm border border-accent/30"
            >
              {t("game.review")}
            </button>
          )}
          {isActive && !isSpectator && (
            <>
              <button
                onClick={offerDraw}
                disabled={drawOfferSent}
                className="py-2.5 px-4 bg-card hover:opacity-80 text-muted rounded-lg font-medium transition-colors text-sm border border-card-border disabled:opacity-50"
                title={t("game.offerDraw")}
              >
                1/2
              </button>
              <button
                onClick={() => {
                  if (confirmResignPref) {
                    setConfirmingResign(true);
                  } else {
                    resign();
                  }
                }}
                className="py-2.5 px-4 bg-danger-muted hover:bg-danger/20 text-danger rounded-lg font-medium transition-colors text-sm"
              >
                {t("game.resign")}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Resign confirmation dialog */}
      {confirmingResign && (
        <div
          className="fixed inset-0 bg-background/60 backdrop-blur-sm z-50 flex items-center justify-center"
          onClick={() => setConfirmingResign(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-card rounded-xl p-6 max-w-sm shadow-2xl border border-card-border mx-4"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === "Escape") setConfirmingResign(false); }}
          >
            <p className="text-sm mb-4">{t("game.resign")}?</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setConfirmingResign(false)}
                className="px-3 py-1.5 text-sm text-muted hover:text-foreground transition-colors"
              >
                {t("online.cancel")}
              </button>
              <button
                onClick={() => { setConfirmingResign(false); resign(); }}
                className="px-3 py-1.5 text-sm bg-danger text-white rounded-md hover:opacity-90 transition-opacity"
              >
                {t("game.resign")}
              </button>
            </div>
          </div>
        </div>
      )}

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
