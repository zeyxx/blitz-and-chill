"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSession } from "@/hooks/useSession";

interface ProfileData {
  user: { id: string; name: string; email: string; image: string | null };
  rating: { rating: number; rd: number; gamesPlayed: number } | null;
  stats: { wins: number; losses: number; draws: number; total: number };
}

export default function ProfilePage() {
  const t = useTranslations("profile");
  const { data: session, isPending } = useSession();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    fetch("/api/profile")
      .then((res) => res.ok ? res.json() : null)
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session]);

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

  if (loading || !profile) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  const winRate = profile.stats.total > 0
    ? Math.round((profile.stats.wins / profile.stats.total) * 100)
    : 0;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        {profile.user.image ? (
          <img
            src={profile.user.image}
            alt={profile.user.name}
            className="w-16 h-16 rounded-full border-2 border-card-border"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center text-2xl font-bold text-white">
            {profile.user.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold">{profile.user.name}</h1>
          <p className="text-sm text-muted">{profile.user.email}</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <StatCard label={t("rating")} value={profile.rating?.rating ?? 1500} />
        <StatCard label={t("gamesPlayed")} value={profile.stats.total} />
        <StatCard label={t("winRate")} value={`${winRate}%`} />
        <StatCard label={t("rd")} value={profile.rating?.rd ?? 350} />
      </div>

      {/* W/L/D breakdown */}
      <div className="bg-card border border-card-border rounded-xl p-4 mb-6">
        <h2 className="text-sm font-medium text-muted mb-3">{t("breakdown")}</h2>
        <div className="flex gap-6">
          <div>
            <span className="text-green-500 font-bold text-lg">{profile.stats.wins}</span>
            <span className="text-xs text-muted ml-1">{t("wins")}</span>
          </div>
          <div>
            <span className="text-red-500 font-bold text-lg">{profile.stats.losses}</span>
            <span className="text-xs text-muted ml-1">{t("losses")}</span>
          </div>
          <div>
            <span className="text-muted font-bold text-lg">{profile.stats.draws}</span>
            <span className="text-xs text-muted ml-1">{t("draws")}</span>
          </div>
        </div>
      </div>

      <Link
        href="/games"
        className="text-sm text-accent hover:underline"
      >
        {t("viewGames")}
      </Link>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-card border border-card-border rounded-lg p-3 text-center">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
