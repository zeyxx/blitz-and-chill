"use client";

import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { TIME_CONTROLS } from "@blitzchill/shared";
import { getSocket } from "@/lib/socket";

export default function InvitePage() {
  const params = useParams<{ userId: string }>();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations();

  const inviterId = params.userId;
  const [inviterName, setInviterName] = useState<string | null>(null);
  const [inviterImage, setInviterImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingGame, setCreatingGame] = useState(false);

  // Fetch inviter profile
  useEffect(() => {
    const fetchInviter = async () => {
      try {
        const res = await fetch(`/api/invite/${inviterId}`);
        if (res.ok) {
          const data = await res.json();
          setInviterName(data.name);
          setInviterImage(data.image);
        } else {
          setInviterName(t("invite.unknownInviter"));
        }
      } catch (error) {
        console.error("[invite] fetch inviter error:", error);
        setInviterName(t("invite.unknownInviter"));
      } finally {
        setLoading(false);
      }
    };
    fetchInviter();
  }, [inviterId, t]);

  // Analytics: track invite link opened
  useEffect(() => {
    const trackOpen = async () => {
      try {
        await fetch("/api/analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "invite_link_opened",
            sessionId: "invite-session",
            device: typeof window !== "undefined" && window.innerWidth < 768 ? "mobile" : "desktop",
            payload: { ref: "invite" },
          }),
        });
      } catch (error) {
        console.error("[invite] analytics error:", error);
      }
    };
    trackOpen();
  }, []);

  const handlePlayNow = useCallback(() => {
    setCreatingGame(true);
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const create = () => {
      socket.emit("game:create", { timeControl: TIME_CONTROLS["blitz_5_3"]! }, (result) => {
        // Store inviter info in sessionStorage for the waiting screen
        if (result?.gameId) {
          sessionStorage.setItem(`inviter:${result.gameId}`, inviterId);
          if (inviterName) {
            sessionStorage.setItem(`invitername:${result.gameId}`, inviterName);
          }
        }
        router.push(`/play/online/${result.gameId}?ref=invite&inviter=${inviterId}`);
      });
    };

    if (socket.connected) create();
    else socket.once("connect", create);
  }, [router, inviterId, inviterName]);

  const handleLearnFirst = useCallback(() => {
    router.push(`/${locale}/learn?next=/invite/${inviterId}`);
  }, [router, locale, inviterId]);

  if (loading) {
    return (
      <div
        className="bc-brand bc-grain"
        style={{
          position: "fixed",
          top: "3.5rem",
          left: 0,
          right: 0,
          bottom: 0,
          overflow: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "clamp(20px, 4vh, 48px) clamp(20px, 5vw, 56px)",
        }}
      >
        <div className="text-accent animate-pulse text-lg">{t("game.loading")}</div>
      </div>
    );
  }

  return (
    <div
      className="bc-brand bc-grain"
      style={{
        position: "fixed",
        top: "3.5rem",
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "auto",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(20px, 4vh, 48px) clamp(20px, 5vw, 56px)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "clamp(20px, 3vh, 32px)",
          maxWidth: 480,
          width: "100%",
          textAlign: "center",
        }}
      >
        {/* Inviter profile */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          {inviterImage && (
            <img
              src={inviterImage}
              alt={inviterName ?? "inviter"}
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
              }}
            />
          )}
          <div>
            <h2 className="t-h2" style={{ margin: 0 }}>
              {t("invite.title", { name: inviterName ?? t("invite.unknownInviter") })}
            </h2>
            <p className="t-tagline" style={{ margin: 0, marginTop: 10 }}>
              {t("invite.subtitle")}
            </p>
          </div>
        </div>

        {/* Funnel fork */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            width: "100%",
          }}
        >
          <button
            onClick={handlePlayNow}
            disabled={creatingGame}
            className="bc-btn-solid"
            style={{
              opacity: creatingGame ? 0.6 : 1,
              cursor: creatingGame ? "not-allowed" : "pointer",
            }}
          >
            {t("invite.playNow")}
          </button>
          <button
            onClick={handleLearnFirst}
            disabled={creatingGame}
            className="bc-btn-ghost"
            style={{
              opacity: creatingGame ? 0.6 : 1,
              cursor: creatingGame ? "not-allowed" : "pointer",
            }}
          >
            {t("invite.learnFirst")}
          </button>
        </div>

        {/* Time control label */}
        <p className="t-label" style={{ margin: 0, color: "var(--bc-fg-whisper)" }}>
          {t("invite.timeControl")}
        </p>
      </div>
    </div>
  );
}
