"use client";

import { useTranslations } from "next-intl";
import type { PersonalityResult } from "@blitzchill/shared";
import { useLocalPersonality } from "@/hooks/useLocalPersonality";
import { Logotype, BookplateSeal } from "@/components/brand";
import { Link } from "@/i18n/navigation";

type CardVariant = "public" | "owner" | "compact";

interface PersonalityCardProps {
  /** Pre-computed result (server-flow). Ignored when `source="local"`. */
  result?: PersonalityResult;
  /** "local" reads useLocalPersonality; "prop" uses props.result. */
  source?: "local" | "prop";
  /** "public" = sober share-ready face. "owner" = + bookplate seal. */
  variant?: CardVariant;
  /** Owner-view only: mint count drives the seal opacity ramp. */
  mintCount?: number;
}

function confidencePhrase(
  t: ReturnType<typeof useTranslations<"personality">>,
  confidence: number,
  games: number,
): string {
  if (confidence < 0.6) return t("confidenceSketch", { games });
  if (confidence < 0.9) return t("confidenceRevealed", { games });
  return t("confidenceAffirmed", { games });
}

export const PersonalityCard = ({
  result,
  source = "prop",
  variant = "public",
  mintCount = 0,
}: PersonalityCardProps) => {
  const t = useTranslations("personality");
  const tArchetype = useTranslations("archetype");
  const local = useLocalPersonality();
  const effective: PersonalityResult | null =
    source === "local" ? local : (result ?? null);

  if (!effective) {
    if (variant === "compact") {
      return (
        <div
          className="bc-brand"
          style={{
            width: "100%",
            padding: "14px 16px",
            border: "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)",
            borderRadius: 8,
            background: "var(--color-forest-900)",
            fontSize: "0.78rem",
            fontStyle: "italic",
            color: "var(--color-cream-50)",
            opacity: 0.6,
            textAlign: "center",
          }}
        >
          {t("noGamesYet")}
        </div>
      );
    }
    return (
      <div
        className="bc-brand bc-grain"
        style={{
          aspectRatio: "40 / 21",
          width: "100%",
          maxWidth: 1200,
          padding: "clamp(32px, 6%, 96px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p className="t-tagline" style={{ textAlign: "center" }}>
          {t("noGamesYet")}
        </p>
      </div>
    );
  }

  const { archetype, stats, confidence, signals } = effective;
  const isOwner = variant === "owner";

  if (variant === "compact") {
    return (
      <article
        className="bc-brand"
        style={{
          width: "100%",
          padding: "16px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          border: "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)",
          borderRadius: 8,
          background: "var(--color-forest-900)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span
            style={{
              fontFamily: "var(--bc-font-display)",
              fontSize: "1.1rem",
              fontWeight: 500,
              color: "var(--color-amber-500)",
              letterSpacing: "-0.005em",
              lineHeight: 1.15,
            }}
          >
            {archetype.name}
          </span>
          <span
            style={{
              fontStyle: "italic",
              fontSize: "0.78rem",
              color: "var(--color-cream-50)",
              opacity: 0.7,
              lineHeight: 1.3,
            }}
          >
            {tArchetype(`${archetype.id}.tagline`)}
          </span>
        </div>

        <hr
          className="bc-hairline"
          aria-hidden="true"
          style={{ width: "100%", opacity: 0.4, margin: 0 }}
        />

        <ul
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {stats.map((s) => (
            <li
              key={s.label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: 8,
                fontSize: "0.75rem",
              }}
            >
              <span style={{ color: "var(--color-cream-50)", opacity: 0.55 }}>
                {s.label}
              </span>
              <span
                style={{
                  color: "var(--color-cream-50)",
                  fontFamily: "var(--font-mono, monospace)",
                  fontWeight: 600,
                }}
              >
                {s.value}
              </span>
            </li>
          ))}
        </ul>

        <p
          style={{
            margin: 0,
            fontSize: "0.7rem",
            color: "var(--color-cream-50)",
            opacity: 0.55,
            lineHeight: 1.3,
          }}
        >
          {confidencePhrase(t, confidence, signals.gamesAnalyzed)}
        </p>

        {confidence >= 0.618 && (
          <Link
            href={`/tribe/${archetype.id}`}
            style={{
              fontSize: "0.7rem",
              color: "var(--color-amber-500)",
              textDecoration: "underline",
              textUnderlineOffset: "3px",
              textDecorationColor: "color-mix(in srgb, var(--color-amber-500) 50%, transparent)",
              alignSelf: "flex-start",
            }}
          >
            {t("joinTribe", { name: archetype.name })}
          </Link>
        )}
      </article>
    );
  }

  return (
    <article
      className="bc-brand bc-grain"
      style={{
        position: "relative",
        aspectRatio: "40 / 21",
        width: "100%",
        maxWidth: 1200,
        padding: "clamp(40px, 8%, 96px) clamp(40px, 8%, 96px)",
        overflow: "hidden",
      }}
    >
      {isOwner && mintCount > 0 && (
        <div
          style={{
            position: "absolute",
            right: "clamp(40px, 8%, 88px)",
            top: "clamp(32px, 6%, 64px)",
          }}
        >
          <BookplateSeal size={96} mintCount={mintCount} />
        </div>
      )}

      <h2
        className="t-hero"
        style={{
          margin: 0,
          marginTop: "clamp(8px, 2%, 24px)",
          maxWidth: "min(100%, 880px)",
        }}
      >
        {archetype.name}
      </h2>

      <p
        className="t-tagline"
        style={{
          margin: 0,
          marginTop: 24,
          maxWidth: "min(100%, 880px)",
        }}
      >
        {tArchetype(`${archetype.id}.tagline`)}
      </p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "clamp(32px, 5%, 72px)",
          marginTop: "clamp(40px, 7%, 84px)",
        }}
      >
        {stats.map((s) => (
          <div
            key={s.label}
            style={{ display: "flex", flexDirection: "column", maxWidth: 240 }}
          >
            <span className="t-label">{s.label}</span>
            <span className="t-stat" style={{ marginTop: 12 }}>
              {s.value}
            </span>
          </div>
        ))}
      </div>

      <hr
        className="bc-hairline"
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "clamp(40px, 8%, 96px)",
          bottom: "clamp(80px, 14%, 128px)",
        }}
      />
      <p
        className="t-confidence"
        style={{
          position: "absolute",
          left: "clamp(40px, 8%, 96px)",
          bottom: "clamp(48px, 9%, 88px)",
          margin: 0,
        }}
      >
        {confidencePhrase(t, confidence, signals.gamesAnalyzed)}
      </p>

      {confidence >= 0.618 && (
        <Link
          href={`/tribe/${archetype.id}`}
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            bottom: "clamp(40px, 8%, 80px)",
            color: "var(--color-cream-50)",
            opacity: 0.55,
            fontSize: "clamp(0.6rem, 1.2vw, 0.75rem)",
            textDecoration: "underline",
            textUnderlineOffset: "3px",
            textDecorationColor: "color-mix(in srgb, var(--color-cream-50) 35%, transparent)",
            whiteSpace: "nowrap",
          }}
        >
          {t("joinTribe", { name: archetype.name })}
        </Link>
      )}

      <div
        style={{
          position: "absolute",
          right: "clamp(40px, 8%, 96px)",
          bottom: "clamp(40px, 8%, 80px)",
        }}
      >
        <Logotype size={22} />
      </div>
    </article>
  );
};
