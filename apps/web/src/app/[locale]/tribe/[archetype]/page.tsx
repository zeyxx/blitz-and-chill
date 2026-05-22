"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { ARCHETYPES } from "@/lib/personality-sdk/read";

interface TribeMember {
  walletAddress: string;
  confidence: number;
  assetAddress: string;
  issuedAt: string;
}

interface TribeData {
  archetype: string;
  members: TribeMember[];
  total: number;
}

function shortWallet(addr: string): string {
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

function ConfidenceBar({ value }: { value: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", minWidth: "100px" }}>
      <div
        style={{
          flex: 1,
          height: "4px",
          background: "color-mix(in srgb, var(--color-cream-50) 15%, transparent)",
          borderRadius: "2px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.round(value * 100)}%`,
            height: "100%",
            background: "var(--color-amber-500)",
            borderRadius: "2px",
          }}
        />
      </div>
      <span style={{ fontSize: "0.75rem", color: "var(--color-amber-500)", minWidth: "36px", textAlign: "right" }}>
        {Math.round(value * 100)}%
      </span>
    </div>
  );
}

export default function TribePage({ params }: { params: Promise<{ archetype: string; locale: string }> }) {
  const t = useTranslations();
  const [archetypeId, setArchetypeId] = useState<string>("");
  const [data, setData] = useState<TribeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    params.then(({ archetype }) => {
      setArchetypeId(archetype);
      fetch(`/api/tribe/${encodeURIComponent(archetype)}`)
        .then((r) => r.json())
        .then((d: TribeData) => setData(d))
        .catch(() => setData(null))
        .finally(() => setLoading(false));
    });
  }, [params]);

  const archetypeMeta = archetypeId ? ARCHETYPES[archetypeId] : null;

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)]"
      style={{ background: "var(--color-forest-950)" }}
    >
      {/* Hero */}
      <div
        style={{
          padding: "3rem 1.5rem 2rem",
          borderBottom: "1px solid color-mix(in srgb, var(--color-cream-50) 8%, transparent)",
          textAlign: "center",
        }}
      >
        {archetypeMeta ? (
          <>
            <h1
              className="t-heading"
              style={{
                color: "var(--color-amber-500)",
                fontSize: "clamp(1.8rem, 5vw, 3rem)",
                marginBottom: "0.5rem",
              }}
            >
              {t("tribe.title", { name: archetypeMeta.name })}
            </h1>
            <p
              className="t-tagline"
              style={{
                color: "var(--color-cream-50)",
                opacity: 0.7,
                fontSize: "clamp(0.9rem, 2vw, 1.1rem)",
                fontStyle: "italic",
              }}
            >
              {t(`archetype.${archetypeId}.tagline` as Parameters<typeof t>[0])}
            </p>
          </>
        ) : (
          <h1 style={{ color: "var(--color-cream-50)" }}>{archetypeId}</h1>
        )}

        {data && (
          <p style={{ color: "var(--color-cream-50)", opacity: 0.45, fontSize: "0.875rem", marginTop: "1rem" }}>
            {t("tribe.members", { n: data.total })}
          </p>
        )}
      </div>

      {/* Leaderboard */}
      <div style={{ maxWidth: "640px", margin: "0 auto", padding: "2rem 1.5rem" }}>
        <h2
          style={{
            color: "var(--color-cream-50)",
            opacity: 0.5,
            fontSize: "0.75rem",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            marginBottom: "1rem",
          }}
        >
          {t("tribe.leaderboard")}
        </h2>

        {loading && (
          <div style={{ display: "flex", justifyContent: "center", padding: "3rem 0" }}>
            <div className="w-6 h-6 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          </div>
        )}

        {!loading && (!data || data.members.length === 0) && (
          <p style={{ color: "var(--color-cream-50)", opacity: 0.45, fontSize: "0.9rem", textAlign: "center", padding: "3rem 0" }}>
            {t("tribe.noMembers")}
          </p>
        )}

        {!loading && data && data.members.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {data.members.map((member, i) => (
              <div
                key={member.assetAddress}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  padding: "0.75rem 1rem",
                  background: i === 0
                    ? "color-mix(in srgb, var(--color-amber-500) 8%, transparent)"
                    : "var(--color-forest-900)",
                  borderRadius: "8px",
                  border: i === 0
                    ? "1px solid color-mix(in srgb, var(--color-amber-500) 30%, transparent)"
                    : "1px solid color-mix(in srgb, var(--color-cream-50) 6%, transparent)",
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
                  }}
                >
                  {t("tribe.rank", { rank: i + 1 })}
                </span>

                <a
                  href={`https://explorer.solana.com/address/${member.walletAddress}?cluster=${process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet"}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    color: "var(--color-cream-50)",
                    opacity: 0.8,
                    fontSize: "0.85rem",
                    fontFamily: "var(--font-mono, monospace)",
                    textDecoration: "none",
                  }}
                >
                  {shortWallet(member.walletAddress)}
                </a>

                <ConfidenceBar value={member.confidence} />
              </div>
            ))}
          </div>
        )}

        {/* Discord CTA placeholder */}
        <div style={{ marginTop: "2.5rem", textAlign: "center" }}>
          <p style={{ color: "var(--color-cream-50)", opacity: 0.3, fontSize: "0.8rem" }}>
            {t("tribe.joinDiscord")} — coming soon
          </p>
        </div>

        {/* Disclosure */}
        <div style={{ marginTop: "3rem", maxWidth: "560px", margin: "3rem auto 0" }}>
          <div
            style={{
              height: "1px",
              background: "color-mix(in srgb, var(--color-cream-50) 8%, transparent)",
              marginBottom: "1.5rem",
            }}
          />
          <p
            style={{
              color: "var(--color-cream-50)",
              opacity: 0.55,
              fontSize: "0.8rem",
              textAlign: "center",
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {t("tribe.honorsystemDisclosure")}
          </p>
        </div>
      </div>
    </div>
  );
}
