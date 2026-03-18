"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import ReviewBoard from "@/components/chess/ReviewBoard";
import type { MoveRecord } from "@blitzchill/shared";

interface StoredMove {
  san: string;
  fen: string;
  timeMs: number;
}

interface GameData {
  id: string;
  result: string;
  endReason: string;
  whiteName: string;
  blackName: string;
  whiteRating: number | null;
  blackRating: number | null;
  moves: StoredMove[] | null;
  timeControl: { base: number; increment: number };
  createdAt: string;
}

export default function GameReplayPage() {
  const t = useTranslations("games");
  const params = useParams();
  const gameId = params.gameId as string;
  const [game, setGame] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`/api/games/${gameId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then(setGame)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [gameId]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2">
        <p className="text-muted">{t("gameNotFound")}</p>
        <Link href="/games" className="text-accent hover:underline text-sm">
          {t("backToGames")}
        </Link>
      </div>
    );
  }

  // Convert stored moves to MoveRecord format for ReviewBoard
  const moveRecords: MoveRecord[] = (game.moves ?? []).map((m, i) => ({
    moveNumber: i + 1,
    san: m.san,
    from: "",
    to: "",
    fen: m.fen,
    timeSpentMs: m.timeMs,
    timestamp: 0,
  }));

  const formatTimeControl = `${Math.floor(game.timeControl.base / 60)}+${game.timeControl.increment}`;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">
            {game.whiteName} vs {game.blackName}
          </h1>
          <p className="text-sm text-muted">
            {game.result} &middot; {t(`endReason.${game.endReason}`)} &middot; {formatTimeControl} &middot;{" "}
            {new Date(game.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Link href="/games" className="text-sm text-muted hover:text-foreground">
          {t("backToGames")}
        </Link>
      </div>

      <ReviewBoard moves={moveRecords} analysisEnabled />
    </div>
  );
}
