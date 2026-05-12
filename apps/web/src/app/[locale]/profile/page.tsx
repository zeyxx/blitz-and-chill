"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { LearningDashboard } from "@/components/profile/LearningDashboard";
import { useSession } from "@/hooks/useSession";
import { authClient } from "@/lib/auth-client";
import { usePreferencesStore } from "@/stores/preferences-store";
import { WalletSection } from "@/components/wallet";

interface ProfileData {
  user: { id: string; name: string; email: string; image: string | null };
  rating: { rating: number; rd: number; gamesPlayed: number } | null;
  stats: { wins: number; losses: number; draws: number; total: number };
  activityStreak: { currentStreak: number; bestStreak: number };
  puzzleRating: {
    rating: number;
    rd: number;
    puzzlesSolved: number;
    puzzlesFailed: number;
    currentStreak: number;
    bestStreak: number;
  } | null;
}

export default function ProfilePage() {
  const t = useTranslations("profile");
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const zenMode = usePreferencesStore((s) => s.zenMode);
  const [actionError, setActionError] = useState<string | null>(null);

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
            className="w-16 h-16 rounded-full border-2 border-card-border shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center text-2xl font-bold text-white shrink-0">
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
        <StatCard label={t("rating")} value={zenMode ? "—" : (profile.rating?.rating ?? 1500)} />
        <StatCard label={t("gamesPlayed")} value={profile.stats.total} />
        <StatCard label={t("winRate")} value={`${winRate}%`} />
        <StatCard label={t("rd")} value={zenMode ? "—" : (profile.rating?.rd ?? 350)} />
      </div>

      {/* Activity streak */}
      {profile.activityStreak.currentStreak > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{t("activityStreak")}</p>
            <p className="text-xs text-muted">{t("streakDesc")}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-accent">{profile.activityStreak.currentStreak}</p>
            <p className="text-xs text-muted">{t("bestStreak")}: {profile.activityStreak.bestStreak}</p>
          </div>
        </div>
      )}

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

      {/* Learning dashboard */}
      <LearningDashboard
        puzzleRating={profile.puzzleRating}
        activityStreak={profile.activityStreak}
      />

      {/* Puzzle stats */}
      {profile.puzzleRating && (
        <div className="bg-card border border-card-border rounded-xl p-4 mt-6">
          <h2 className="text-sm font-medium text-muted mb-3">{t("puzzles")}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label={t("puzzleRating")} value={zenMode ? "—" : profile.puzzleRating.rating} />
            <StatCard label={t("puzzlesSolved")} value={profile.puzzleRating.puzzlesSolved} />
            <StatCard label={t("currentStreak")} value={profile.puzzleRating.currentStreak} />
            <StatCard label={t("bestStreak")} value={profile.puzzleRating.bestStreak} />
          </div>
        </div>
      )}

      {/* Solana Wallet */}
      <div className="mt-8 pt-6 border-t border-card-border">
        <h2 className="text-lg font-semibold mb-4">{t("solanaWallet")}</h2>
        <WalletSection />
      </div>

      {/* GDPR: My Data */}
      <div className="mt-8 pt-6 border-t border-card-border">
        <h2 className="text-lg font-semibold mb-4">{t("myData")}</h2>
        {actionError && (
          <p className="text-sm text-danger mb-3">{actionError}</p>
        )}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            disabled={exporting}
            onClick={async () => {
              setActionError(null);
              setExporting(true);
              try {
                const res = await fetch("/api/account/export");
                if (!res.ok) {
                  setActionError(t("exportError"));
                  return;
                }
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "blitzchill-data-export.json";
                a.click();
                URL.revokeObjectURL(url);
              } catch {
                setActionError(t("exportError"));
              } finally {
                setExporting(false);
              }
            }}
            className="px-4 py-2 bg-card border border-card-border rounded-lg text-sm font-medium hover:opacity-80 transition-colors disabled:opacity-50"
          >
            {exporting ? t("exporting") : t("exportData")}
          </button>

          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2 bg-danger-muted hover:bg-danger/20 text-danger rounded-lg text-sm font-medium transition-colors"
            >
              {t("deleteAccount")}
            </button>
          ) : (
            <div className="flex flex-col gap-2 p-3 bg-card border border-danger/30 rounded-lg">
              <p className="text-sm text-danger">{t("deleteWarning")}</p>
              <div className="flex gap-2">
                <button
                  disabled={deleting}
                  onClick={async () => {
                    setActionError(null);
                    setDeleting(true);
                    try {
                      const res = await fetch("/api/account", { method: "DELETE" });
                      if (!res.ok) {
                        setActionError(t("deleteError"));
                        return;
                      }
                      await authClient.signOut();
                      router.push("/");
                    } catch {
                      setActionError(t("deleteError"));
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="px-4 py-1.5 bg-danger text-white rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  {t("deleteConfirm")}
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-1.5 bg-card border border-card-border rounded-lg text-sm font-medium"
                >
                  {t("cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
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
