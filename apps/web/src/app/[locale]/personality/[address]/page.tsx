"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import type { Badge } from "@/lib/wallet/types";

export default function PublicPersonalityPage() {
  const t = useTranslations("wallet");
  const params = useParams();
  const address = params.address as string;
  const [badge, setBadge] = useState<Badge | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/personality/badge?address=${encodeURIComponent(address)}`)
      .then(async (res) => {
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(errText || `Error: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.badge) {
          setBadge(data.badge);
        } else {
          setError(t("errorNoGames"));
        }
      })
      .catch((err) => {
        if (err.message.includes("429")) {
          setError(t("errorRateLimitTitle"));
        } else if (err.message.includes("Network")) {
          setError(t("errorNetworkTitle"));
        } else {
          setError(t("errorServerTitle"));
        }
      })
      .finally(() => setLoading(false));
  }, [address, t]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <Link href="/personality" className="text-accent hover:underline text-sm mb-4 inline-block">
          ← {t("connected")}
        </Link>
        <h1 className="text-2xl font-bold mb-2">{t("chessPersonality")}</h1>
        <p className="text-sm text-muted">
          <code className="bg-muted px-2 py-1 rounded text-xs">
            {address.substring(0, 8)}...{address.substring(address.length - 8)}
          </code>
        </p>
      </div>

      {error ? (
        <div className="p-4 bg-danger-muted border border-danger rounded">
          <p className="text-danger text-sm font-medium">{error}</p>
        </div>
      ) : badge ? (
        <div className="space-y-6">
          <iframe
            src={`/api/og/personality/${address}`}
            className="w-full border border-card-border rounded-lg"
            style={{ aspectRatio: "1.91 / 1" }}
          />

          <div className="bg-card border border-card-border rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-lg font-bold text-accent">{badge.archetype}</h2>
                <p className="text-xs text-foreground/70 mt-1">
                  {t("confidence", { confidence: Math.round(badge.confidence * 100) })}
                </p>
                <p className="text-xs text-foreground/60 mt-1">
                  {t("gamesAnalyzed", { count: badge.gamesAnalyzed })}
                </p>
              </div>
            </div>

            <div className="border-t border-card-border pt-4">
              <h3 className="text-sm font-semibold mb-3">Signals</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="text-xs">
                  <p className="text-foreground/60">Time Control</p>
                  <p className="text-sm font-bold">{badge.signals.time}</p>
                </div>
                <div className="text-xs">
                  <p className="text-foreground/60">Variance</p>
                  <p className="text-sm font-bold">{badge.signals.variance}</p>
                </div>
                <div className="text-xs">
                  <p className="text-foreground/60">Aggression</p>
                  <p className="text-sm font-bold">{badge.signals.aggression}</p>
                </div>
                <div className="text-xs">
                  <p className="text-foreground/60">Resign Rate</p>
                  <p className="text-sm font-bold">{badge.signals.resign_rate}</p>
                </div>
                <div className="text-xs">
                  <p className="text-foreground/60">Game Length</p>
                  <p className="text-sm font-bold">{badge.signals.game_length}</p>
                </div>
                <div className="text-xs">
                  <p className="text-foreground/60">Opening Speed</p>
                  <p className="text-sm font-bold">{badge.signals.opening_speed}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-lg p-4">
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
              }}
              className="w-full px-4 py-2 bg-accent text-accent-foreground rounded text-sm font-medium hover:opacity-90 transition"
            >
              Copier le lien de profil
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
