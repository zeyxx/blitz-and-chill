"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { TIME_CONTROLS } from "@blitzchill/shared";
import type { TimeControl } from "@blitzchill/shared";
import { getSocket } from "@/lib/socket";
import { useMatchmaking, type MatchFoundData } from "@/hooks/useMatchmaking";

type LobbyState = "setup" | "searching" | "creating" | "matched";

/**
 * Curated 5-step ladder, named for amateurs (not FIDE jargon).
 * Correspondence is shown to telegraph the no-pressure roadmap; gameplay-side
 * 24h/move is not wired yet so the slot is intentionally disabled.
 */
type TcOption = {
  key: keyof typeof TIME_CONTROLS | "correspondence";
  duration: string; // shown big
  vibeKey:
    | "tcQuick"
    | "tcStandard"
    | "tcChill"
    | "tcLong"
    | "tcCorrespondence";
  disabled?: boolean;
};

const TC_OPTIONS: TcOption[] = [
  { key: "bullet_1_0", duration: "1 min", vibeKey: "tcQuick" },
  { key: "blitz_5_3", duration: "5 min + 3s", vibeKey: "tcStandard" },
  { key: "rapid_10_0", duration: "10 min", vibeKey: "tcChill" },
  { key: "classical_30_0", duration: "30 min", vibeKey: "tcLong" },
  { key: "correspondence", duration: "24h / move", vibeKey: "tcCorrespondence", disabled: true },
];

type ActiveKey = keyof typeof TIME_CONTROLS;

export default function OnlineLobbyPage() {
  const router = useRouter();
  const t = useTranslations("online");
  const [lobbyState, setLobbyState] = useState<LobbyState>("setup");
  const [selectedKey, setSelectedKey] = useState<ActiveKey>("blitz_5_3");

  const onMatchFound = useCallback(
    (data: MatchFoundData) => {
      setLobbyState("matched");
      sessionStorage.setItem(`chessmate:color:${data.gameId}`, data.yourColor);
      setTimeout(() => router.push(`/play/online/${data.gameId}`), 500);
    },
    [router],
  );

  const { searchTimeMs, error, showFallback, joinQueue, leaveQueue } =
    useMatchmaking(onMatchFound);

  const tc: TimeControl = TIME_CONTROLS[selectedKey]!;

  const handleCreateChallenge = useCallback(() => {
    setLobbyState("creating");
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const create = () => {
      socket.emit("game:create", { timeControl: tc }, (result) => {
        router.push(`/play/online/${result.gameId}`);
      });
    };
    if (socket.connected) create();
    else socket.once("connect", create);
  }, [router, tc]);

  const handleFindMatch = useCallback(() => {
    setLobbyState("searching");
    joinQueue(tc);
  }, [joinQueue, tc]);

  const handleCancelSearch = useCallback(() => {
    leaveQueue();
    setLobbyState("setup");
  }, [leaveQueue]);

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  };

  return (
    <div
      className="bc-brand bc-grain"
      style={{
        position: "fixed",
        top: "3.5rem",
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(20px, 4vh, 48px) clamp(20px, 5vw, 56px)",
      }}
    >
      {lobbyState === "setup" && (
        <SetupView
          t={t}
          selectedKey={selectedKey}
          onSelect={(k) => setSelectedKey(k)}
          onPrimary={handleCreateChallenge}
          onSecondary={handleFindMatch}
        />
      )}

      {lobbyState === "searching" && (
        <SearchingView
          t={t}
          tcLabel={tc.label}
          elapsed={formatTime(searchTimeMs)}
          error={error}
          showFallback={showFallback}
          onCancel={handleCancelSearch}
          onFallback={() => {
            leaveQueue();
            router.push("/play/solo");
          }}
        />
      )}

      {lobbyState === "creating" && <PulseLine label={t("creating")} />}
      {lobbyState === "matched" && <PulseLine label={t("matchFound")} />}
    </div>
  );
}

/* ============================================================
   Setup view — picker + dual CTA, hero pacing.
   ============================================================ */

function SetupView({
  t,
  selectedKey,
  onSelect,
  onPrimary,
  onSecondary,
}: {
  t: ReturnType<typeof useTranslations<"online">>;
  selectedKey: ActiveKey;
  onSelect: (k: ActiveKey) => void;
  onPrimary: () => void;
  onSecondary: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "clamp(28px, 5vh, 48px)",
        maxWidth: 760,
        width: "100%",
        textAlign: "center",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <h1 className="t-h1" style={{ margin: 0 }}>
          {t("createChallenge")}
        </h1>
        <p className="t-tagline" style={{ margin: 0, maxWidth: 520 }}>
          {t("challengeDescription")}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={t("createChallenge")}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
          gap: 10,
          width: "100%",
          maxWidth: 720,
        }}
      >
        {TC_OPTIONS.map((opt) => {
          const active = !opt.disabled && selectedKey === opt.key;
          const dimmed = opt.disabled;
          return (
            <button
              key={opt.key}
              role="radio"
              aria-checked={active}
              aria-disabled={dimmed}
              disabled={dimmed}
              onClick={() => !dimmed && onSelect(opt.key as ActiveKey)}
              style={{
                padding: "16px 10px",
                background: active ? "var(--bc-amber-500)" : "transparent",
                color: active
                  ? "var(--bc-forest-950)"
                  : dimmed
                  ? "var(--bc-fg-whisper)"
                  : "var(--bc-fg)",
                border: `1px solid ${
                  active ? "var(--bc-amber-500)" : "var(--bc-rule)"
                }`,
                borderRadius: 0,
                cursor: dimmed ? "not-allowed" : "pointer",
                transition:
                  "background var(--bc-t-micro) var(--bc-ease), border-color var(--bc-t-micro) var(--bc-ease), color var(--bc-t-micro) var(--bc-ease)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                fontFamily: "inherit",
                position: "relative",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--bc-font-display)",
                  fontSize: 22,
                  lineHeight: 1.1,
                  fontWeight: 500,
                  letterSpacing: "-0.005em",
                }}
              >
                {opt.duration}
              </span>
              <span
                className="t-label"
                style={{
                  color: active
                    ? "var(--bc-forest-950)"
                    : dimmed
                    ? "var(--bc-fg-whisper)"
                    : "var(--bc-fg-quiet)",
                  fontSize: 10,
                }}
              >
                {t(opt.vibeKey)}
              </span>
              {dimmed && (
                <span
                  className="t-label"
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 8,
                    fontSize: 9,
                    color: "var(--bc-amber-muted)",
                    letterSpacing: "0.16em",
                  }}
                >
                  {t("tcSoon")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        <button onClick={onPrimary} className="bc-btn-solid">
          {t("createChallenge")}
        </button>
        <button onClick={onSecondary} className="bc-btn-ghost">
          {t("findMatch")}
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   Searching state — pulse, elapsed, optional AI fallback.
   ============================================================ */

function SearchingView({
  t,
  tcLabel,
  elapsed,
  error,
  showFallback,
  onCancel,
  onFallback,
}: {
  t: ReturnType<typeof useTranslations<"online">>;
  tcLabel: string;
  elapsed: string;
  error: string | null;
  showFallback: boolean;
  onCancel: () => void;
  onFallback: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "clamp(20px, 4vh, 36px)",
        maxWidth: 480,
        textAlign: "center",
      }}
    >
      <Pulse />
      <div>
        <p className="t-h2" style={{ margin: 0 }}>
          {t("searching")}
        </p>
        <p className="t-tagline" style={{ margin: 0, marginTop: 8 }}>
          {tcLabel}
        </p>
        <p
          className="t-mono"
          style={{ margin: 0, marginTop: 12, color: "var(--bc-accent)" }}
        >
          {elapsed}
        </p>
      </div>

      {error && (
        <p className="t-ui" style={{ margin: 0, color: "var(--bc-fg-muted)" }}>
          {error}
        </p>
      )}

      {showFallback && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <p className="t-tagline" style={{ margin: 0, fontSize: "1rem" }}>
            {t("noOpponent")}
          </p>
          <button onClick={onFallback} className="bc-btn-solid">
            {t("playVsAI")}
          </button>
        </div>
      )}

      <button onClick={onCancel} className="bc-btn-ghost">
        {t("cancel")}
      </button>
    </div>
  );
}

/* ============================================================
   Pulse — single concentric amber ring (replaces v1 chess emoji).
   ============================================================ */

function Pulse() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "relative",
        width: 80,
        height: 80,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <span
        style={{
          position: "absolute",
          inset: 0,
          border: "1px solid var(--bc-amber-500)",
          borderRadius: "50%",
          opacity: 0.45,
          animation: "bc-pulse 1800ms var(--bc-ease) infinite",
        }}
      />
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: "var(--bc-amber-500)",
        }}
      />
    </div>
  );
}

function PulseLine({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      <Pulse />
      <p className="t-tagline" style={{ margin: 0 }}>
        {label}
      </p>
    </div>
  );
}
