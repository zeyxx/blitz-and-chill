"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import GameSetup, { type GameSetupConfig } from "@/components/chess/GameSetup";
import { getSocket } from "@/lib/socket";
import { useMatchmaking, type MatchFoundData } from "@/hooks/useMatchmaking";

type LobbyState = "setup" | "searching" | "creating" | "matched";

export default function OnlineLobbyPage() {
  const router = useRouter();
  const t = useTranslations("online");
  const [lobbyState, setLobbyState] = useState<LobbyState>("setup");
  const [selectedLabel, setSelectedLabel] = useState<string>("");

  const onMatchFound = useCallback(
    (data: MatchFoundData) => {
      setLobbyState("matched");
      // Store assigned color so the game page can set playerColor immediately,
      // bypassing the socket.id comparison which fails for authenticated users.
      sessionStorage.setItem(`chessmate:color:${data.gameId}`, data.yourColor);
      setTimeout(() => {
        router.push(`/play/online/${data.gameId}`);
      }, 500);
    },
    [router]
  );

  const { searchTimeMs, error, showFallback, joinQueue, leaveQueue } =
    useMatchmaking(onMatchFound);

  // --- Find Match (matchmaking queue) ---
  const handleFindMatch = useCallback(
    (config: GameSetupConfig) => {
      setSelectedLabel(config.timeControl.label);
      setLobbyState("searching");
      joinQueue(config.timeControl);
    },
    [joinQueue]
  );

  // --- Create Challenge Link (direct game) ---
  const handleCreateChallenge = useCallback(
    (config: GameSetupConfig) => {
      setLobbyState("creating");

      const socket = getSocket();
      if (!socket.connected) socket.connect();

      const create = () => {
        socket.emit("game:create", { timeControl: config.timeControl }, (result) => {
          router.push(`/play/online/${result.gameId}`);
        });
      };

      if (socket.connected) create();
      else socket.once("connect", create);
    },
    [router]
  );

  const handleCancelSearch = useCallback(() => {
    leaveQueue();
    setLobbyState("setup");
  }, [leaveQueue]);

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  };

  if (lobbyState === "searching") {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="relative w-20 h-20">
            <div className="w-20 h-20 rounded-full border-4 border-accent/30 animate-ping absolute inset-0" />
            <div className="w-20 h-20 rounded-full border-4 border-accent flex items-center justify-center text-2xl">
              ♔
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-foreground">{t("searching")}</h2>
            <p className="text-sm text-muted">{selectedLabel}</p>
            <p className="text-lg font-mono text-accent">{formatTime(searchTimeMs)}</p>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          {showFallback && (
            <div className="bg-card border border-card-border rounded-xl p-4 space-y-2 max-w-xs">
              <p className="text-sm text-muted">{t("noOpponent")}</p>
              <button
                onClick={() => {
                  leaveQueue();
                  setLobbyState("setup");
                  router.push("/play/solo");
                }}
                className="w-full px-4 py-2 rounded-lg bg-accent text-accent-foreground text-sm font-medium hover:opacity-90 transition-opacity"
              >
                {t("playVsAI")}
              </button>
            </div>
          )}

          <button
            onClick={handleCancelSearch}
            className="px-6 py-2 rounded-lg border border-border text-sm font-medium hover:bg-surface transition-colors"
          >
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  }

  if (lobbyState === "matched") {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="text-4xl animate-bounce">♔♚</div>
          <h2 className="text-xl font-semibold text-accent">{t("matchFound")}</h2>
        </div>
      </div>
    );
  }

  if (lobbyState === "creating") {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
        <div className="text-accent animate-pulse text-lg">{t("creating")}</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
      <GameSetup
        onStart={handleCreateChallenge}
        onSecondaryAction={handleFindMatch}
        submitLabel={t("createChallenge")}
        secondaryLabel={t("findMatch")}
        mode="online"
        description={t("challengeDescription")}
      />
    </div>
  );
}
