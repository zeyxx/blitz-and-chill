"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/hooks/useSession";

interface GameSummary {
  id: string;
  result: string;
  endReason: string;
  whiteName: string;
  blackName: string;
  whiteRating: number | null;
  blackRating: number | null;
  whiteId: string | null;
  blackId: string | null;
  timeControl: { base: number; increment: number };
  createdAt: string;
}

interface GamesResponse {
  games: GameSummary[];
  page: number;
  totalPages: number;
  total: number;
}

export default function GamesPage() {
  const t = useTranslations("games");
  const { data: session, isPending } = useSession();
  const [data, setData] = useState<GamesResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchGames = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/games?page=${p}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) fetchGames(page);
  }, [session, page, fetchGames]);

  if (isPending) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <p className="text-muted">{t("signInRequired")}</p>
        <Link href="/login" className="mt-2 text-accent hover:underline text-sm">
          {t("signIn")}
        </Link>
      </div>
    );
  }

  const formatTimeControl = (tc: { base: number; increment: number }) =>
    `${Math.floor(tc.base / 60)}+${tc.increment}`;

  const getResultForUser = (game: GameSummary): "win" | "loss" | "draw" => {
    const isWhite = game.whiteId === session.user.id;
    if (game.result === "1/2-1/2") return "draw";
    if (game.result === "1-0") return isWhite ? "win" : "loss";
    return isWhite ? "loss" : "win";
  };

  const resultColor = (r: "win" | "loss" | "draw") =>
    r === "win" ? "text-green-500" : r === "loss" ? "text-red-500" : "text-muted";

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t("title")}</h1>

      {loading && !data && (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      )}

      {data && data.games.length === 0 && (
        <p className="text-muted text-center py-12">{t("noGames")}</p>
      )}

      {data && data.games.length > 0 && (
        <>
          <div className="space-y-2">
            {data.games.map((game) => {
              const result = getResultForUser(game);
              return (
                <Link
                  key={game.id}
                  href={`/games/${game.id}`}
                  className="block bg-card border border-card-border rounded-lg px-4 py-3 hover:bg-card/80 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`font-bold text-sm shrink-0 ${resultColor(result)}`}>
                        {t(`result.${result}`)}
                      </span>
                      <span className="text-sm truncate">
                        {game.whiteName} vs {game.blackName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted shrink-0">
                      <span>{formatTimeControl(game.timeControl)}</span>
                      <span>{new Date(game.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 bg-card border border-card-border rounded text-sm disabled:opacity-30"
              >
                {t("prev")}
              </button>
              <span className="text-sm text-muted">
                {page} / {data.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={page === data.totalPages}
                className="px-3 py-1.5 bg-card border border-card-border rounded text-sm disabled:opacity-30"
              >
                {t("next")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
