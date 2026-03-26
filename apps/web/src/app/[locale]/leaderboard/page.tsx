"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePreferencesStore } from "@/stores/preferences-store";

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  image: string | null;
  rating: number;
  rd: number;
  gamesPlayed: number;
}

export default function LeaderboardPage() {
  const t = useTranslations("leaderboard");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const zenMode = usePreferencesStore((s) => s.zenMode);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((res) => res.json())
      .then((data) => setEntries(data.leaderboard))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t("title")}</h1>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      )}

      {!loading && entries.length === 0 && (
        <p className="text-muted text-center py-12">{t("noPlayers")}</p>
      )}

      {!loading && entries.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl overflow-x-auto">
          <table className="w-full text-sm min-w-[400px]">
            <thead>
              <tr className="border-b border-card-border text-muted text-left">
                <th className="px-4 py-3 w-12">#</th>
                <th className="px-4 py-3">{t("player")}</th>
                <th className="px-4 py-3 text-right">{t("rating")}</th>
                <th className="px-4 py-3 text-right">{t("games")}</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr
                  key={entry.userId}
                  className="border-b border-card-border/50 last:border-0 hover:bg-card-border/20 transition-colors"
                >
                  <td className="px-4 py-3 text-muted font-mono">{entry.rank}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/profile/${entry.userId}`}
                      className="flex items-center gap-2 hover:text-accent transition-colors"
                    >
                      {entry.image ? (
                        <img
                          src={entry.image}
                          alt={entry.name}
                          className="w-6 h-6 rounded-full"
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center text-xs font-bold text-accent">
                          {entry.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      {entry.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold">
                    {zenMode ? "—" : entry.rating}
                  </td>
                  <td className="px-4 py-3 text-right text-muted">
                    {entry.gamesPlayed}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
