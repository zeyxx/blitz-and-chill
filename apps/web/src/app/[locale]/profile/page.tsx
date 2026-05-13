"use client";

import { useState, useEffect } from "react";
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

const SUBTLE_BORDER = "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)";
const SECTION_HEADING = {
  color: "var(--color-cream-50)",
  opacity: 0.5,
  fontSize: "0.7rem",
  fontWeight: 600,
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
};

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
      .then((res) => (res.ok ? res.json() : null))
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session]);

  if (isPending || (session && (loading || !profile))) {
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

  if (!profile) return null;

  const winRate =
    profile.stats.total > 0 ? Math.round((profile.stats.wins / profile.stats.total) * 100) : 0;

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)]"
      style={{ background: "var(--color-forest-950)" }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "2.5rem 1.5rem 4rem" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
          {profile.user.image ? (
            <img
              src={profile.user.image}
              alt={profile.user.name}
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                border: SUBTLE_BORDER,
                flexShrink: 0,
              }}
            />
          ) : (
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: "color-mix(in srgb, var(--color-amber-500) 15%, transparent)",
                color: "var(--color-amber-500)",
                fontSize: "1.5rem",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {profile.user.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <h1
              className="t-heading"
              style={{
                color: "var(--color-cream-50)",
                fontSize: "clamp(1.4rem, 3.5vw, 1.8rem)",
                margin: 0,
                lineHeight: 1.1,
              }}
            >
              {profile.user.name}
            </h1>
            <p
              style={{
                color: "var(--color-cream-50)",
                opacity: 0.45,
                fontSize: "0.85rem",
                margin: "0.25rem 0 0",
              }}
            >
              {profile.user.email}
            </p>
          </div>
        </div>

        {/* Stats grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "0.6rem",
            marginBottom: "1.5rem",
          }}
        >
          <StatCard label={t("rating")} value={zenMode ? "—" : profile.rating?.rating ?? 1500} />
          <StatCard label={t("gamesPlayed")} value={profile.stats.total} />
          <StatCard label={t("winRate")} value={`${winRate}%`} />
          <StatCard label={t("rd")} value={zenMode ? "—" : profile.rating?.rd ?? 350} />
        </div>

        {/* Activity streak */}
        {profile.activityStreak.currentStreak > 0 && (
          <PanelCard style={{ marginBottom: "1rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <p style={{ color: "var(--color-cream-50)", fontSize: "0.85rem", margin: 0, fontWeight: 500 }}>
                  {t("activityStreak")}
                </p>
                <p style={{ color: "var(--color-cream-50)", opacity: 0.5, fontSize: "0.72rem", margin: "0.25rem 0 0" }}>
                  {t("streakDesc")}
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p
                  style={{
                    color: "var(--color-amber-500)",
                    fontSize: "1.6rem",
                    fontWeight: 700,
                    margin: 0,
                    fontFamily: "var(--font-mono, monospace)",
                    lineHeight: 1,
                  }}
                >
                  {profile.activityStreak.currentStreak}
                </p>
                <p style={{ color: "var(--color-cream-50)", opacity: 0.45, fontSize: "0.7rem", margin: "0.25rem 0 0" }}>
                  {t("bestStreak")}: {profile.activityStreak.bestStreak}
                </p>
              </div>
            </div>
          </PanelCard>
        )}

        {/* W/L/D breakdown */}
        <PanelCard style={{ marginBottom: "1rem" }}>
          <p style={SECTION_HEADING}>{t("breakdown")}</p>
          <div style={{ display: "flex", gap: "1.5rem", marginTop: "0.75rem" }}>
            <BreakdownItem
              count={profile.stats.wins}
              label={t("wins")}
              color="var(--color-amber-500)"
            />
            <BreakdownItem
              count={profile.stats.losses}
              label={t("losses")}
              color="color-mix(in srgb, var(--color-cream-50) 35%, transparent)"
            />
            <BreakdownItem
              count={profile.stats.draws}
              label={t("draws")}
              color="color-mix(in srgb, var(--color-cream-50) 55%, transparent)"
            />
          </div>
        </PanelCard>

        <div style={{ marginBottom: "1.5rem" }}>
          <Link
            href="/games"
            style={{
              color: "var(--color-amber-500)",
              fontSize: "0.8rem",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
              textDecorationColor:
                "color-mix(in srgb, var(--color-amber-500) 40%, transparent)",
            }}
          >
            {t("viewGames")} →
          </Link>
        </div>

        {/* Learning dashboard */}
        <LearningDashboard
          puzzleRating={profile.puzzleRating}
          activityStreak={profile.activityStreak}
        />

        {/* Puzzle stats */}
        {profile.puzzleRating && (
          <PanelCard style={{ marginTop: "1rem" }}>
            <p style={SECTION_HEADING}>{t("puzzles")}</p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: "0.6rem",
                marginTop: "0.75rem",
              }}
            >
              <StatCard label={t("puzzleRating")} value={zenMode ? "—" : profile.puzzleRating.rating} bare />
              <StatCard label={t("puzzlesSolved")} value={profile.puzzleRating.puzzlesSolved} bare />
              <StatCard label={t("currentStreak")} value={profile.puzzleRating.currentStreak} bare />
              <StatCard label={t("bestStreak")} value={profile.puzzleRating.bestStreak} bare />
            </div>
          </PanelCard>
        )}

        {/* Solana Wallet */}
        <div style={{ marginTop: "2rem", paddingTop: "1.5rem", borderTop: SUBTLE_BORDER }}>
          <h2 style={SECTION_HEADING}>{t("solanaWallet")}</h2>
          <div style={{ marginTop: "1rem" }}>
            <WalletSection />
          </div>
        </div>

        {/* GDPR: My Data */}
        <div style={{ marginTop: "2rem", paddingTop: "1.5rem", borderTop: SUBTLE_BORDER }}>
          <h2 style={SECTION_HEADING}>{t("myData")}</h2>

          {actionError && (
            <p
              style={{
                color: "color-mix(in srgb, var(--color-amber-500) 70%, white 30%)",
                fontSize: "0.8rem",
                margin: "0.75rem 0",
              }}
            >
              {actionError}
            </p>
          )}

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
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
              style={{
                padding: "0.5rem 1rem",
                background: "transparent",
                border: SUBTLE_BORDER,
                borderRadius: "6px",
                color: "var(--color-cream-50)",
                opacity: exporting ? 0.4 : 0.85,
                fontSize: "0.8rem",
                cursor: exporting ? "not-allowed" : "pointer",
              }}
            >
              {exporting ? t("exporting") : t("exportData")}
            </button>

            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                style={{
                  padding: "0.5rem 1rem",
                  background: "transparent",
                  border:
                    "1px solid color-mix(in srgb, var(--color-amber-500) 35%, transparent)",
                  borderRadius: "6px",
                  color:
                    "color-mix(in srgb, var(--color-amber-500) 75%, white 25%)",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                {t("deleteAccount")}
              </button>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                  padding: "0.85rem",
                  background: "var(--color-forest-900)",
                  border:
                    "1px solid color-mix(in srgb, var(--color-amber-500) 35%, transparent)",
                  borderRadius: "6px",
                }}
              >
                <p
                  style={{
                    color:
                      "color-mix(in srgb, var(--color-amber-500) 75%, white 25%)",
                    fontSize: "0.8rem",
                    margin: 0,
                  }}
                >
                  {t("deleteWarning")}
                </p>
                <div style={{ display: "flex", gap: "0.5rem" }}>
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
                    style={{
                      padding: "0.4rem 0.9rem",
                      background: "var(--color-amber-500)",
                      color: "var(--color-forest-950)",
                      border: "none",
                      borderRadius: "4px",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: deleting ? "not-allowed" : "pointer",
                      opacity: deleting ? 0.5 : 1,
                    }}
                  >
                    {t("deleteConfirm")}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    style={{
                      padding: "0.4rem 0.9rem",
                      background: "transparent",
                      border: SUBTLE_BORDER,
                      borderRadius: "4px",
                      color: "var(--color-cream-50)",
                      opacity: 0.7,
                      fontSize: "0.78rem",
                      cursor: "pointer",
                    }}
                  >
                    {t("cancel")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  bare = false,
}: {
  label: string;
  value: string | number;
  bare?: boolean;
}) {
  return (
    <div
      style={{
        background: bare ? "transparent" : "var(--color-forest-900)",
        border: bare ? "none" : SUBTLE_BORDER,
        borderRadius: "8px",
        padding: bare ? "0.5rem 0" : "0.85rem",
        textAlign: "center",
      }}
    >
      <p
        style={{
          color: "var(--color-cream-50)",
          fontSize: "1.15rem",
          fontWeight: 700,
          margin: 0,
          fontFamily: "var(--font-mono, monospace)",
          lineHeight: 1.1,
        }}
      >
        {value}
      </p>
      <p
        style={{
          color: "var(--color-cream-50)",
          opacity: 0.45,
          fontSize: "0.68rem",
          margin: "0.35rem 0 0",
        }}
      >
        {label}
      </p>
    </div>
  );
}

function PanelCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: "var(--color-forest-900)",
        border: SUBTLE_BORDER,
        borderRadius: "8px",
        padding: "1rem 1.1rem",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function BreakdownItem({
  count,
  label,
  color,
}: {
  count: number;
  label: string;
  color: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: "0.35rem" }}>
      <span
        style={{
          color,
          fontWeight: 700,
          fontSize: "1.15rem",
          fontFamily: "var(--font-mono, monospace)",
        }}
      >
        {count}
      </span>
      <span style={{ color: "var(--color-cream-50)", opacity: 0.45, fontSize: "0.72rem" }}>
        {label}
      </span>
    </div>
  );
}
