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

const SUBTLE_BORDER = "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)";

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
    <div
      className="min-h-[calc(100vh-3.5rem)]"
      style={{ background: "var(--color-forest-950)" }}
    >
      <div
        style={{
          padding: "3rem 1.5rem 2rem",
          borderBottom: SUBTLE_BORDER,
          textAlign: "center",
        }}
      >
        <h1
          className="t-heading"
          style={{
            color: "var(--color-amber-500)",
            fontSize: "clamp(1.6rem, 4vw, 2.4rem)",
            margin: 0,
          }}
        >
          {t("title")}
        </h1>
      </div>

      <div style={{ maxWidth: "640px", margin: "0 auto", padding: "2rem 1.5rem" }}>
        {loading && (
          <div style={{ display: "flex", justifyContent: "center", padding: "3rem 0" }}>
            <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          </div>
        )}

        {!loading && entries.length === 0 && (
          <p
            style={{
              color: "var(--color-cream-50)",
              opacity: 0.45,
              fontSize: "0.9rem",
              textAlign: "center",
              padding: "3rem 0",
            }}
          >
            {t("noPlayers")}
          </p>
        )}

        {!loading && entries.length > 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.5rem",
            }}
          >
            {entries.map((entry, i) => (
              <div
                key={entry.userId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  padding: "0.75rem 1rem",
                  background:
                    i === 0
                      ? "color-mix(in srgb, var(--color-amber-500) 8%, transparent)"
                      : "var(--color-forest-900)",
                  borderRadius: "8px",
                  border:
                    i === 0
                      ? "1px solid color-mix(in srgb, var(--color-amber-500) 30%, transparent)"
                      : SUBTLE_BORDER,
                }}
              >
                <span
                  style={{
                    color: i === 0 ? "var(--color-amber-500)" : "var(--color-cream-50)",
                    opacity: i === 0 ? 1 : 0.35,
                    fontSize: i === 0 ? "0.9rem" : "0.8rem",
                    fontWeight: 600,
                    minWidth: "28px",
                    textAlign: "center",
                    fontFamily: "var(--font-mono, monospace)",
                  }}
                >
                  {entry.rank}
                </span>

                <Link
                  href={`/profile/${entry.userId}`}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    color: "var(--color-cream-50)",
                    opacity: 0.85,
                    fontSize: "0.9rem",
                    textDecoration: "none",
                    minWidth: 0,
                  }}
                >
                  {entry.image ? (
                    <img
                      src={entry.image}
                      alt={entry.name}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background:
                          "color-mix(in srgb, var(--color-amber-500) 18%, transparent)",
                        color: "var(--color-amber-500)",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {entry.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {entry.name}
                  </span>
                </Link>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: 2,
                    minWidth: 80,
                  }}
                >
                  <span
                    style={{
                      color: "var(--color-cream-50)",
                      fontFamily: "var(--font-mono, monospace)",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                    }}
                  >
                    {zenMode ? "—" : entry.rating}
                  </span>
                  <span
                    style={{
                      color: "var(--color-cream-50)",
                      opacity: 0.4,
                      fontSize: "0.7rem",
                    }}
                  >
                    {t("games")}: {entry.gamesPlayed}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
