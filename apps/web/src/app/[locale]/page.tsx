"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCallback, useRef, useEffect, useState } from "react";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { useLocalPersonality } from "@/hooks/useLocalPersonality";
import { useSession } from "@/hooks/useSession";
import { PersonalityCard } from "@/components/PersonalityCard";
import WelcomeOverlay from "@/components/onboarding/WelcomeOverlay";

const N_THRESHOLD = 5;
const TRIBE_CONFIDENCE_GATE = 0.618;

// Approximate footprint, in px, of everything below the PersonalityCard
// inside the hero: tagline (~3rem) + CTA row (~3rem) + discovery row
// (~1.5rem) + principles line (~1rem) + 3 gaps (≈6rem) + outer paddings
// (≈4rem) ≈ 18.5rem. Rounded up to give the card breathing room on 720p
// laptops with chrome eating into the viewport.
const HERO_BELOW_CARD_PX = 320;

export default function Home() {
  const t = useTranslations("home");
  const tInvite = useTranslations("invite");
  const session = useSession();
  const games = useLocalGamesStore((s) => s.games);
  const gameCount = games.length;
  const personality = useLocalPersonality();

  const [inviteCopied, setInviteCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const handleCopyInvite = useCallback(async () => {
    if (!session.data?.user?.id) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const inviteUrl = `${origin}/invite/${session.data.user.id}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setInviteCopied(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setInviteCopied(false), 2000);
    } catch (error) {
      console.error("[home] copy invite link error:", error);
    }
  }, [session.data?.user?.id]);

  const heroLine =
    gameCount === 0
      ? t("heroLineEmpty")
      : gameCount < N_THRESHOLD
      ? t("heroLineSketch")
      : t("heroLineRevealed");

  const ready = gameCount >= N_THRESHOLD;
  const primaryHref = ready ? "/mint" : "/play/solo";
  const primaryLabel = ready ? t("affixSeal") : t("playVsAi");

  // Discovery row — progressive disclosure: Learn + Puzzles are always
  // available (skill paths never go away); post-threshold the row also
  // surfaces game history and, when confident, the user's tribe.
  const showTribe =
    ready && personality !== null && personality.confidence >= TRIBE_CONFIDENCE_GATE;
  const discoveryLinks: { href: string; label: string }[] = [
    { href: "/learn", label: t("discoverLearn") },
    { href: "/puzzles", label: t("discoverPuzzles") },
    ...(ready ? [{ href: "/games", label: t("discoverGames") }] : []),
    ...(showTribe && personality
      ? [{ href: `/tribe/${personality.archetype.id}`, label: t("discoverTribe") }]
      : []),
  ];

  return (
    <>
      <WelcomeOverlay />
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
          padding: "clamp(16px, 3vh, 32px) clamp(20px, 4vw, 48px)",
          gap: "clamp(20px, 3vh, 36px)",
        }}
      >
        <div
          style={{
            width: "100%",
            // Three-way clamp: design cap, mobile-width safety, and a
            // height-derived term that scales the 40:21 card to the room
            // left under the hero footer. Whichever is smallest wins.
            maxWidth: `min(1100px, 92vw, calc((100vh - ${HERO_BELOW_CARD_PX}px) * 40 / 21))`,
          }}
        >
          <PersonalityCard variant="public" source="local" />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            maxWidth: 720,
            textAlign: "center",
          }}
        >
          <p className="t-tagline" style={{ margin: 0 }}>
            {heroLine}
          </p>

          <div
            style={{
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <Link href={primaryHref} className="bc-btn-solid">
              {primaryLabel}
            </Link>
            <Link href="/play/online" className="bc-btn-ghost">
              {t("playWithFriend")}
            </Link>
          </div>

          <nav
            aria-label="Discover"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.6rem 0.9rem",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {discoveryLinks.map((link, i) => (
              <span
                key={link.href}
                style={{ display: "inline-flex", alignItems: "center", gap: "0.9rem" }}
              >
                <Link
                  href={link.href}
                  className="t-label"
                  style={{
                    color: "var(--bc-fg)",
                    opacity: 0.7,
                    textDecoration: "underline",
                    textUnderlineOffset: "4px",
                    textDecorationColor: "color-mix(in srgb, var(--bc-fg) 25%, transparent)",
                  }}
                >
                  {link.label}
                </Link>
                {i < discoveryLinks.length - 1 && (
                  <span
                    aria-hidden="true"
                    style={{ color: "var(--bc-fg-whisper)", fontSize: "0.7rem" }}
                  >
                    ·
                  </span>
                )}
              </span>
            ))}
          </nav>

          {session.data?.user?.id && (
            <button
              onClick={handleCopyInvite}
              className="bc-btn-ghost t-label"
              style={{
                margin: 0,
              }}
            >
              {inviteCopied ? tInvite("copiedInviteLink") : tInvite("copyInviteLink")}
            </button>
          )}

          <p
            className="t-label"
            style={{ margin: 0, color: "var(--bc-fg-whisper)" }}
          >
            {t("principles")}
          </p>
        </div>
      </div>
    </>
  );
}
