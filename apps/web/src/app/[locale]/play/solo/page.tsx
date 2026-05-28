"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import ChessBoard from "@/components/chess/ChessBoard";
import ChessClock from "@/components/chess/ChessClock";
import MoveHistory from "@/components/chess/MoveHistory";
import GameInfo from "@/components/chess/GameInfo";
import GameOverDialog from "@/components/chess/GameOverDialog";
import GameSetup from "@/components/chess/GameSetup";
import PromotionDialog from "@/components/chess/PromotionDialog";
import { Modal, Button, ErrorBoundary } from "@/components/ui";
import { PersonalityCard } from "@/components/PersonalityCard";
import { reportError } from "@/lib/error-reporter";
import MoveTip from "@/components/onboarding/MoveTip";
import { useSoloGame } from "@/hooks/useSoloGame";
import { useSaveNudge } from "@/hooks/useSaveNudge";
import { Link } from "@/i18n/navigation";

export default function SoloPage() {
  const t = useTranslations();
  const {
    gameStarted,
    timeControl,
    pendingPromotion,
    confirmingResign,
    playerColor,
    isGameOver,
    isThinking,
    boardDisabled,
    clock,
    coaching,
    illegalMoveError,
    handleMove,
    handlePromotionSelect,
    handleStart,
    autoStartOnboarding,
    coachingContext,
    handleNewGame,
    handleResign,
    doResign,
    handleFlipBoard,
    handleIllegalMove,
    setConfirmingResign,
    setShowGameOver,
    setPendingPromotion,
    getLegalMovesForSquare,
    getIllegalMoveReason,
    isReplaying,
    replayFen,
    replayIndex,
    canGoBack,
    canGoForward,
    goToPreviousMove,
    goToNextMove,
    exitReplay,
    isExploring,
    exploreFen,
    exploreMoveCount,
    canUndo,
    enterExplore,
    exitExplore,
    exploreMove,
    undoExploreMove,
  } = useSoloGame();

  const { show: showSaveNudge, dismiss: dismissSaveNudge } = useSaveNudge();

  // First-ever visit: skip GameSetup, start immediately vs bot L1 no clock
  const autoStartRef = useRef(autoStartOnboarding);
  autoStartRef.current = autoStartOnboarding;
  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("bc_onboarding_done")) {
      autoStartRef.current();
      localStorage.setItem("bc_onboarding_done", "1");
    }
  }, []); // intentionally empty — first mount only

  // Pre-game setup screen — Forest Evening backdrop (matches /play/online)
  if (!gameStarted) {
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
        <GameSetup onStart={handleStart} />
      </div>
    );
  }

  const topSide = playerColor === "w" ? "b" : "w";
  const bottomSide = playerColor === "w" ? "w" : "b";

  return (
    <ErrorBoundary onError={(err, info) => reportError(err, { componentStack: info.componentStack ?? undefined, type: "react-boundary" })}>
    <div className="min-h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row gap-4 p-4 max-w-6xl mx-auto lg:overflow-hidden">
      {/* Board column with clocks */}
      <div className="flex-1 flex flex-col items-center justify-center gap-2 relative">
        {/* Illegal move error toast */}
        {illegalMoveError && (
          <div
            className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10 px-4 py-2 rounded-lg bg-red-500/20 border border-red-500/50 text-red-300 text-sm animate-pulse"
            style={{ pointerEvents: "none" }}
          >
            {t(`solo.illegalMove.${illegalMoveError}`)}
          </div>
        )}

        {timeControl && (
          <div className="w-full max-w-[min(100vw,80vh)]">
            <ChessClock
              timeMs={topSide === "w" ? clock.whiteMs : clock.blackMs}
              isActive={clock.activeSide === topSide}
              label={topSide === playerColor
                ? (topSide === "w" ? t("solo.white") : t("solo.black"))
                : (topSide === "w" ? t("solo.whiteAi") : t("solo.blackAi"))}
              side="top"
            />
          </div>
        )}

        <MoveTip />
        <ChessBoard
          onMove={isExploring ? exploreMove : handleMove}
          getLegalMoves={getLegalMovesForSquare}
          disabled={boardDisabled || isReplaying || isExploring}
          displayFen={isExploring ? exploreFen || undefined : isReplaying ? replayFen || undefined : undefined}
          hintArrow={!isExploring ? coaching.hintMove : undefined}
          onIllegalMove={handleIllegalMove}
          getIllegalMoveReason={getIllegalMoveReason}
        />

        {timeControl && (
          <div className="w-full max-w-[min(100vw,80vh)]">
            <ChessClock
              timeMs={bottomSide === "w" ? clock.whiteMs : clock.blackMs}
              isActive={clock.activeSide === bottomSide}
              label={bottomSide === playerColor
                ? (bottomSide === "w" ? t("solo.white") : t("solo.black"))
                : (bottomSide === "w" ? t("solo.whiteAi") : t("solo.blackAi"))}
              side="bottom"
            />
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="w-full lg:w-80 flex flex-col gap-3 lg:overflow-y-auto">
        <div className="bg-card rounded-xl p-4 border border-card-border">
          <GameInfo />
        </div>

        <div className="bg-card rounded-xl p-4 border border-card-border flex-1 min-h-0 flex flex-col">
          <h3 className="text-sm font-medium text-muted mb-2 shrink-0">{t("game.moves")}</h3>
          <MoveHistory
            classifications={coaching.coachingMode !== "off" ? coaching.classifications : undefined}
            isReplaying={isReplaying}
            replayIndex={replayIndex}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            onPrevious={goToPreviousMove}
            onNext={goToNextMove}
            onExit={exitReplay}
          />
        </div>

        <PersonalityCard source="local" variant="compact" />

        {isExploring && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
            <p className="text-sm text-amber-100 mb-2">
              {t("solo.exploreMode")} ({exploreMoveCount} {exploreMoveCount === 1 ? t("solo.move") : t("solo.moves")})
            </p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                className="flex-1"
                size="sm"
                onClick={undoExploreMove}
                disabled={!canUndo}
              >
                {t("solo.undoExplore")}
              </Button>
              <Button
                variant="accent"
                className="flex-1"
                size="sm"
                onClick={exitExplore}
              >
                {t("solo.exitExplore")}
              </Button>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" onClick={handleNewGame}>
            {t("game.newGame")}
          </Button>
          {coaching.coachingMode === "hints" && !isExploring && (
            <Button
              variant="accent"
              onClick={coaching.requestHint}
              disabled={isGameOver || isThinking || coaching.isEvaluating}
              title={t("solo.hint")}
            >
              {coaching.isEvaluating ? "..." : t("solo.hint")}
            </Button>
          )}
          {!isExploring && (
            <Button variant="ghost" onClick={enterExplore} title={t("solo.exploreMoves")}>
              {t("solo.explore")}
            </Button>
          )}
          <Button variant="ghost" onClick={handleFlipBoard} title={t("solo.switchSides")}>
            {t("solo.flip")}
          </Button>
          <Button variant="danger" onClick={handleResign} disabled={isGameOver || isExploring}>
            {t("game.resign")}
          </Button>
        </div>
      </div>

      {/* Dialogs */}
      <PromotionDialog
        isOpen={pendingPromotion !== null}
        color={playerColor}
        onSelect={handlePromotionSelect}
        onCancel={() => setPendingPromotion(null)}
      />

      <Modal open={confirmingResign} onClose={() => setConfirmingResign(false)}>
        <p className="text-sm mb-4">{t("game.resign")}?</p>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => setConfirmingResign(false)}>
            {t("online.cancel")}
          </Button>
          <Button variant="danger" size="sm" onClick={doResign}>
            {t("game.resign")}
          </Button>
        </div>
      </Modal>

      <GameOverDialog
        onNewGame={handleNewGame}
        onClose={() => setShowGameOver(false)}
        coachingContext={coachingContext}
      />

      {/* Save nudge — shown after game 3 for anonymous users */}
      {showSaveNudge && (
        <div
          style={{
            position: "fixed",
            bottom: "1.5rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            padding: "0.75rem 1.25rem",
            background: "var(--color-forest-900, #1a2e1a)",
            border: "1px solid color-mix(in srgb, var(--color-cream-50, #f5f0e8) 20%, transparent)",
            borderRadius: "8px",
            boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
            maxWidth: "min(90vw, 420px)",
          }}
        >
          <p style={{ color: "var(--color-cream-50, #f5f0e8)", fontSize: "0.875rem", margin: 0 }}>
            {t("onboarding.saveNudge")}
          </p>
          <Link
            href="/login"
            style={{
              whiteSpace: "nowrap",
              padding: "0.35rem 0.9rem",
              background: "var(--color-amber-500, #f59e0b)",
              color: "var(--color-forest-950, #0a1a0a)",
              borderRadius: "4px",
              fontSize: "0.8rem",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            {t("onboarding.signIn")}
          </Link>
          <button
            onClick={dismissSaveNudge}
            style={{
              background: "none",
              border: "none",
              color: "var(--color-cream-50, #f5f0e8)",
              opacity: 0.5,
              cursor: "pointer",
              fontSize: "1.1rem",
              padding: "0 0.25rem",
            }}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}
