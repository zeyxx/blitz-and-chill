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

type GameOutcome = "win" | "loss" | "draw";

const SUBTLE_BORDER = "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)";

function outcomeColor(outcome: GameOutcome): string {
  if (outcome === "win") return "var(--color-amber-500)";
  if (outcome === "loss") return "color-mix(in srgb, var(--color-cream-50) 35%, transparent)";
  return "color-mix(in srgb, var(--color-cream-50) 55%, transparent)";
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
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) fetchGames(page);
  }, [session, page, fetchGames]);

  if (isPending) {
    return (
      <div
        className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center"
        style={{ background: "var(--color-forest-950)" }}
      >
        <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div
        className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-4 gap-3"
        style={{ background: "var(--color-forest-950)" }}
      >
        <p style={{ color: "var(--color-cream-50)", opacity: 0.6, fontSize: "0.9rem" }}>
          {t("signInRequired")}
        </p>
        <Link
          href="/login"
          style={{
            color: "var(--color-amber-500)",
            fontSize: "0.85rem",
            textDecoration: "underline",
            textUnderlineOffset: "3px",
          }}
        >
          {t("signIn")}
        </Link>
      </div>
    );
  }

  const formatTimeControl = (tc: { base: number; increment: number }) =>
    `${Math.floor(tc.base / 60)}+${tc.increment}`;

  const getResultForUser = (game: GameSummary): GameOutcome => {
    const isWhite = game.whiteId === session.user.id;
    if (game.result === "1/2-1/2") return "draw";
    if (game.result === "1-0") return isWhite ? "win" : "loss";
    return isWhite ? "loss" : "win";
  };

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

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "2rem 1.5rem" }}>
        {loading && !data && (
          <div style={{ display: "flex", justifyContent: "center", padding: "3rem 0" }}>
            <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          </div>
        )}

        {data && data.games.length === 0 && (
          <p
            style={{
              color: "var(--color-cream-50)",
              opacity: 0.45,
              fontSize: "0.9rem",
              textAlign: "center",
              padding: "3rem 0",
            }}
          >
            {t("noGames")}
          </p>
        )}

        {data && data.games.length > 0 && (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {data.games.map((game) => {
                const outcome = getResultForUser(game);
                return (
                  <Link
                    key={game.id}
                    href={`/games/${game.id}`}
                    style={{
                      display: "block",
                      padding: "0.85rem 1rem",
                      background: "var(--color-forest-900)",
                      borderRadius: "8px",
                      border: SUBTLE_BORDER,
                      textDecoration: "none",
                      transition: "border-color 0.15s",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.5rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            color: outcomeColor(outcome),
                            fontWeight: 700,
                            fontSize: "0.78rem",
                            letterSpacing: "0.06em",
                            textTransform: "uppercase",
                            flexShrink: 0,
                          }}
                        >
                          {t(`result.${outcome}`)}
                        </span>
                        <span
                          style={{
                            color: "var(--color-cream-50)",
                            opacity: 0.8,
                            fontSize: "0.85rem",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {game.whiteName} vs {game.blackName}
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "0.75rem",
                          fontSize: "0.72rem",
                          color: "var(--color-cream-50)",
                          opacity: 0.45,
                          flexShrink: 0,
                          fontFamily: "var(--font-mono, monospace)",
                        }}
                      >
                        <span>{formatTimeControl(game.timeControl)}</span>
                        <span>{new Date(game.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {data.totalPages > 1 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.75rem",
                  marginTop: "1.5rem",
                }}
              >
                <PagerButton
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {t("prev")}
                </PagerButton>
                <span
                  style={{
                    color: "var(--color-cream-50)",
                    opacity: 0.55,
                    fontSize: "0.8rem",
                    fontFamily: "var(--font-mono, monospace)",
                  }}
                >
                  {page} / {data.totalPages}
                </span>
                <PagerButton
                  disabled={page === data.totalPages}
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                >
                  {t("next")}
                </PagerButton>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function PagerButton({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "0.4rem 0.95rem",
        background: "transparent",
        border: SUBTLE_BORDER,
        borderRadius: "4px",
        color: "var(--color-cream-50)",
        opacity: disabled ? 0.25 : 0.75,
        fontSize: "0.78rem",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "opacity 0.15s",
      }}
    >
      {children}
    </button>
  );
}
