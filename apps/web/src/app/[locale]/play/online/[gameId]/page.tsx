"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import ChessBoard from "@/components/chess/ChessBoard";
import ChessClock from "@/components/chess/ChessClock";
import MoveHistory from "@/components/chess/MoveHistory";
import PromotionDialog from "@/components/chess/PromotionDialog";
import DisconnectBanner from "@/components/chess/DisconnectBanner";
import ChatPanel from "@/components/chess/ChatPanel";
import ReviewBoard from "@/components/chess/ReviewBoard";
import { Modal, Button, ErrorBoundary } from "@/components/ui";
import { reportError } from "@/lib/error-reporter";
import { useOnlineGameLogic } from "@/hooks/useOnlineGameLogic";
import { useOnlineGameRecord } from "@/hooks/useOnlineGameRecord";
import { useGameStore } from "@/stores/game-store";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";

const N_THRESHOLD = 5;

const PIECE_SYMBOLS: Record<string, string> = {
  p: "\u265F", n: "\u265E", b: "\u265D", r: "\u265C", q: "\u265B",
};

export default function OnlineGamePage() {
  const params = useParams<{ gameId: string }>();
  const gameId = params.gameId;
  const t = useTranslations();

  const g = useOnlineGameLogic(gameId);
  const captured = useGameStore((s) => s.captured);

  // Record completed online games into the cumulative local-games store, so
  // the Personality Card and the Mint gate count this game alongside solo.
  useOnlineGameRecord({
    gameId,
    isGameOver: g.isOver,
    moves: g.game?.moves ?? [],
    result: g.game?.result ?? null,
    endReason: g.game?.endReason ?? null,
    playerColor: g.playerColor,
  });

  const totalGamesPlayed = useLocalGamesStore((s) => s.games.length);
  const mintReady = totalGamesPlayed >= N_THRESHOLD;

  // Analytics: track invite link conversion when game becomes active
  const inviteConvertedRef = useRef(false);
  useEffect(() => {
    if (g.isActive && !inviteConvertedRef.current) {
      const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
      if (searchParams.get("ref") === "invite") {
        inviteConvertedRef.current = true;
        fetch("/api/analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "invite_link_converted",
            sessionId: "invite-conversion",
            device: typeof window !== "undefined" && window.innerWidth < 768 ? "mobile" : "desktop",
            payload: { ref: "invite" },
          }),
        }).catch((e) => console.error("[online] analytics error:", e));
      }
    }
  }, [g.isActive]);

  // Copy-to-clipboard
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current); }, []);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
  }, []);

  // --- Error ---
  if (g.error) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="bg-card rounded-xl p-8 border border-card-border text-center space-y-4">
          <h2 className="text-xl font-bold text-danger">{t("game.error")}</h2>
          <p className="text-muted">{g.error}</p>
          <Link href="/" className="inline-block px-6 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors">
            {t("game.backToHome")}
          </Link>
        </div>
      </div>
    );
  }

  // --- Connecting ---
  if (!g.isConnected) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          {g.reconnectFailed ? (
            <>
              <div className="text-danger text-lg font-bold">{t("game.error")}</div>
              <p className="text-muted text-sm">{t("game.connectionFailed")}</p>
              <button onClick={() => window.location.reload()} className="px-6 py-2.5 bg-accent text-accent-foreground rounded-lg font-medium transition-colors hover:opacity-90">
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

  // --- Waiting for opponent ---
  if (g.isWaiting) {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const inviterName = typeof window !== "undefined"
      ? sessionStorage.getItem(`invitername:${gameId}`) ?? null
      : null;

    return (
      <div
        className="bc-brand bc-grain"
        style={{
          position: "fixed",
          top: "3.5rem",
          left: 0,
          right: 0,
          bottom: 0,
          overflow: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "clamp(20px, 4vh, 48px) clamp(20px, 5vw, 56px)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "clamp(20px, 3vh, 32px)",
            maxWidth: 480,
            width: "100%",
            textAlign: "center",
          }}
        >
          <div>
            <h2 className="t-h2" style={{ margin: 0 }}>
              {inviterName
                ? t("invite.waitingForInviter", { name: inviterName })
                : t("online.waitingForOpponent")}
            </h2>
            <p className="t-tagline" style={{ margin: 0, marginTop: 10 }}>
              {t("online.shareLink")}
            </p>
          </div>

          {url && (
            <div
              style={{
                background: "var(--bc-cream-50)",
                padding: 18,
                display: "inline-flex",
              }}
            >
              <QRCodeSVG
                value={url}
                size={196}
                fgColor="#0F1410"
                bgColor="transparent"
                level="M"
              />
            </div>
          )}

          <p className="t-label" style={{ margin: 0, color: "var(--bc-fg-whisper)" }}>
            {t("online.scanQR")}
          </p>

          <hr
            className="bc-hairline"
            aria-hidden="true"
            style={{ width: 48, opacity: 0.5 }}
          />

          <div
            className="t-mono"
            style={{
              padding: "12px 16px",
              border: "1px solid var(--bc-rule)",
              color: "var(--bc-fg-muted)",
              wordBreak: "break-all",
              userSelect: "all",
              fontSize: 12,
              maxWidth: "100%",
            }}
          >
            {url}
          </div>

          <button onClick={handleCopy} className="bc-btn-solid">
            {copied ? t("online.copied") : t("online.copyLink")}
          </button>

          {g.game?.config.timeControl && (
            <p className="t-label" style={{ margin: 0, color: "var(--bc-fg-whisper)" }}>
              {g.game.config.timeControl.label}
            </p>
          )}
        </div>
      </div>
    );
  }

  // --- Loading ---
  if (!g.game) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="text-accent animate-pulse text-lg">{t("game.loading")}</div>
      </div>
    );
  }

  const topSide = g.playerColor === "w" ? "b" : "w";
  const bottomSide = g.playerColor === "w" ? "w" : "b";

  // --- Review mode ---
  if (g.reviewMode && g.isOver && g.game.moves.length > 0) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex flex-col gap-4 p-4 max-w-6xl mx-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">{t("review.title")}</h2>
          <Button variant="ghost" onClick={() => g.setReviewMode(false)}>
            {t("game.backToHome")}
          </Button>
        </div>
        <ReviewBoard moves={g.game.moves} orientation={g.playerColor === "b" ? "black" : "white"} analysisEnabled={false} />
      </div>
    );
  }

  // --- Active game ---
  return (
    <ErrorBoundary onError={(err, info) => reportError(err, { componentStack: info.componentStack ?? undefined, type: "react-boundary" })}>
    <div className="min-h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row gap-4 p-4 max-w-6xl mx-auto overflow-x-hidden lg:overflow-hidden">
      {/* Board column */}
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        <div className="w-full max-w-[min(100vw,80vh)]">
          <ChessClock
            timeMs={topSide === "w" ? g.game.clock.whiteMs : g.game.clock.blackMs}
            isActive={g.game.clock.activeColor === topSide}
            label={topSide === "w" ? (g.game.white?.username ?? t("game.white")) : (g.game.black?.username ?? t("game.black"))}
            side="top"
          />
        </div>
        <ChessBoard onMove={g.handleMove} getLegalMoves={g.getLegalMoves} disabled={g.boardDisabled} />
        <div className="w-full max-w-[min(100vw,80vh)]">
          <ChessClock
            timeMs={bottomSide === "w" ? g.game.clock.whiteMs : g.game.clock.blackMs}
            isActive={g.game.clock.activeColor === bottomSide}
            label={bottomSide === "w" ? (g.game.white?.username ?? t("game.white")) : (g.game.black?.username ?? t("game.black"))}
            side="bottom"
          />
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-80 flex flex-col gap-3 lg:overflow-y-auto">
        {/* Status */}
        <div className="bg-card rounded-xl p-4 border border-card-border">
          <div className="text-center space-y-2">
            {g.opponentDisconnected && g.gracePeriodMs > 0 && <DisconnectBanner gracePeriodMs={g.gracePeriodMs} />}
            {g.drawOffered && (
              <div className="space-y-2">
                <p className="text-sm text-muted">{t("game.drawOfferedToYou")}</p>
                <div className="flex gap-2 justify-center">
                  <Button variant="primary" size="sm" onClick={g.acceptDraw}>{t("game.acceptDraw")}</Button>
                  <Button variant="ghost" size="sm" onClick={g.declineDraw}>{t("game.declineDraw")}</Button>
                </div>
              </div>
            )}
            {g.drawOfferSent && !g.drawOffered && (
              <div className="text-sm text-muted animate-pulse">{t("game.drawOfferSent")}</div>
            )}
            {g.isOver && (
              <div>
                <div className={`text-lg font-bold ${
                  g.game.result === "draw" ? "text-warning"
                    : (g.game.result === "white_win" && g.playerColor === "w") || (g.game.result === "black_win" && g.playerColor === "b")
                      ? "text-success" : "text-danger"
                }`}>
                  {g.game.result === "draw" ? t("game.draw")
                    : (g.game.result === "white_win" && g.playerColor === "w") || (g.game.result === "black_win" && g.playerColor === "b")
                      ? t("game.youWon") : t("game.youLost")}
                </div>
                <div className="text-sm text-muted">{g.game.endReason ? t(`game.reason.${g.game.endReason}`) : ""}</div>
                {g.ratingChange !== null && (
                  <div className={`text-sm font-medium ${g.ratingChange >= 0 ? "text-success" : "text-danger"}`}>
                    {g.ratingChange >= 0 ? "+" : ""}{g.ratingChange} ELO
                  </div>
                )}
                {!g.isSpectator && (
                  <div className="mt-3 pt-3 border-t border-card-border space-y-2">
                    {mintReady ? (
                      <>
                        <p className="text-sm text-muted italic">{t("online.mintReady")}</p>
                        <Link
                          href="/mint"
                          className="inline-block px-5 py-2.5 bg-accent hover:opacity-90 text-accent-foreground rounded-lg font-medium text-sm transition-opacity"
                        >
                          {t("online.mintCta")}
                        </Link>
                      </>
                    ) : (
                      <p className="text-xs text-muted">
                        {t("online.mintProgress", { count: totalGamesPlayed })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            {g.isActive && !g.drawOffered && !g.drawOfferSent && !g.opponentDisconnected && (
              <div className="flex items-center justify-center gap-2">
                <div className={`w-3 h-3 rounded-full border border-card-border ${g.game.turn === "w" ? "bg-foreground" : "bg-card"}`} />
                <span className="text-sm text-foreground">
                  {g.isSpectator ? (g.game.turn === "w" ? t("game.whiteToMove") : t("game.blackToMove"))
                    : (g.isPlayerTurn ? t("game.yourTurn") : t("game.opponentTurn"))}
                </span>
              </div>
            )}
            {(g.game.spectatorCount ?? 0) > 0 && (
              <div className="text-xs text-muted">{t("game.spectators", { count: g.game.spectatorCount ?? 0 })}</div>
            )}
          </div>
        </div>

        {/* Captured pieces */}
        {(captured.w.length > 0 || captured.b.length > 0) && (
          <div className="bg-card rounded-xl px-4 py-2 border border-card-border">
            <div className="flex justify-between text-base">
              <div className="flex flex-wrap gap-0.5 opacity-70" title={t("game.capturedByWhite")}>
                {captured.w.map((p, i) => <span key={i}>{PIECE_SYMBOLS[p] ?? p}</span>)}
              </div>
              <div className="flex flex-wrap gap-0.5 opacity-70" title={t("game.capturedByBlack")}>
                {captured.b.map((p, i) => <span key={i}>{PIECE_SYMBOLS[p] ?? p}</span>)}
              </div>
            </div>
          </div>
        )}

        {/* Moves — flex-1 min-h-0 lets the panel shrink so Chat below stays visible */}
        <div className="bg-card rounded-xl p-4 border border-card-border flex-1 min-h-0 flex flex-col">
          <h3 className="text-sm font-medium text-muted mb-2 shrink-0">{t("game.moves")}</h3>
          <MoveHistory />
        </div>

        {/* Chat */}
        <ChatPanel socket={g.socket} playerColor={g.playerColor} />

        {/* Actions */}
        <div className="flex gap-2">
          <Link href="/" className="flex-1 py-2.5 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors text-sm text-center">
            {t("game.newGame")}
          </Link>
          {g.isOver && g.game.moves.length > 0 && (
            <Button variant="accent" onClick={() => g.setReviewMode(true)}>{t("game.review")}</Button>
          )}
          {g.isActive && !g.isSpectator && (
            <>
              <Button variant="ghost" onClick={g.offerDraw} disabled={g.drawOfferSent} title={t("game.offerDraw")}>1/2</Button>
              <Button variant="danger" onClick={g.handleResign}>{t("game.resign")}</Button>
            </>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <Modal open={g.confirmingResign} onClose={() => g.setConfirmingResign(false)}>
        <p className="text-sm mb-4">{t("game.resign")}?</p>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => g.setConfirmingResign(false)}>{t("online.cancel")}</Button>
          <Button variant="danger" size="sm" onClick={g.doResign}>{t("game.resign")}</Button>
        </div>
      </Modal>

      <PromotionDialog
        isOpen={g.pendingPromotion !== null}
        color={g.playerColor ?? "w"}
        onSelect={g.handlePromotionSelect}
        onCancel={() => g.setPendingPromotion(null)}
      />
    </div>
    </ErrorBoundary>
  );
}
