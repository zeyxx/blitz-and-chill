"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import GameSetup from "@/components/chess/GameSetup";
import { getSocket } from "@/lib/socket";
import type { TimeControl, PieceColor } from "@blitzchill/shared";

export default function OnlineLobbyPage() {
  const router = useRouter();
  const t = useTranslations("online");
  const [creating, setCreating] = useState(false);

  const handleStart = useCallback(
    (config: {
      timeControl: TimeControl;
      timeControlKey: string;
      difficulty: number;
      playerColor: PieceColor;
    }) => {
      setCreating(true);

      const socket = getSocket();
      if (!socket.connected) {
        socket.connect();
      }

      const create = () => {
        socket.emit("game:create", { timeControl: config.timeControl }, (result) => {
          router.push(`/play/online/${result.gameId}`);
        });
      };

      if (socket.connected) {
        create();
      } else {
        socket.once("connect", create);
      }
    },
    [router]
  );

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4">
      {creating ? (
        <div className="text-accent animate-pulse text-lg">
          {t("creating")}
        </div>
      ) : (
        <GameSetup onStart={handleStart} mode="online" />
      )}
    </div>
  );
}
