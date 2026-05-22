"use client";

import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useWallet } from "@solana/wallet-adapter-react";
import { Link } from "@/i18n/navigation";
import { PersonalityCard } from "@/components/PersonalityCard";
import { Logotype, Hairline } from "@/components/brand";
import { useLocalPersonality } from "@/hooks/useLocalPersonality";
import {
  useMintPermitStore,
  mintCountForWallet,
} from "@/lib/mint-permit/permit-store";
import type { PersonalityResult } from "@blitzchill/shared";

/**
 * Personality view for a wallet address. Two modes:
 *
 *  - Owner (publicKey === address): render the full owner-variant card from
 *    local personality + the stored permit (bookplate seal scales with the
 *    permit count for that wallet). If a permit was issued, link to the
 *    Arweave URI as the public attestation receipt.
 *
 *  - Visitor (someone else's URL, or no wallet connected): we can't read the
 *    full archetype offline — V1 of the SDK lookup lives post-hackathon. We
 *    show a sober placeholder explaining the absence rather than rendering
 *    a fake card.
 */
export default function PersonalityAddressPage() {
  const t = useTranslations("personality");
  const params = useParams();
  const address = params.address as string;
  const { publicKey } = useWallet();
  const isOwner = publicKey?.toBase58() === address;

  const stored = useMintPermitStore((s) => s.byWallet[address] ?? null);
  const mintCount = useMintPermitStore((s) =>
    mintCountForWallet(s, address),
  );
  const local = useLocalPersonality();

  const ownerResult: PersonalityResult | null = isOwner ? local : null;

  return (
    <main
      className="bc-brand bc-grain"
      style={{ minHeight: "80vh", padding: "64px 24px" }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 48,
          }}
        >
          <Link
            href="/"
            className="t-label"
            style={{ color: "var(--bc-fg-muted)", textDecoration: "none" }}
          >
            ← Blitz & Chill
          </Link>
          <Logotype size={18} />
        </header>

        {isOwner && ownerResult ? (
          <section
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 32,
              alignItems: "center",
            }}
          >
            <PersonalityCard
              result={ownerResult}
              source="prop"
              variant="owner"
              mintCount={mintCount}
            />

            {stored && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 12,
                  marginTop: 24,
                }}
              >
                <Hairline />
                <p
                  className="t-confidence"
                  style={{ margin: 0, textAlign: "center" }}
                >
                  {t("address.sealedTagline")}
                </p>
                <a
                  href={stored.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t-ui"
                  style={{
                    color: "var(--bc-accent)",
                    textDecoration: "underline",
                    textUnderlineOffset: 4,
                    letterSpacing: "0.04em",
                  }}
                >
                  {t("address.readAttestation")} →
                </a>
              </div>
            )}

            <div
              style={{
                marginTop: 48,
                maxWidth: 560,
                margin: "48px auto 0",
                padding: "0 24px",
              }}
            >
              <Hairline />
              <p
                className="t-ui"
                style={{
                  marginTop: 16,
                  fontSize: "0.85rem",
                  color: "var(--bc-fg-quiet)",
                  textAlign: "center",
                  lineHeight: 1.5,
                }}
              >
                {t("personality.honorsystemDisclosure")}
              </p>
            </div>
          </section>
        ) : isOwner && !ownerResult ? (
          <section
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              padding: "64px 24px",
            }}
          >
            <p
              className="t-tagline"
              style={{ textAlign: "center", margin: 0 }}
            >
              {t("address.ownerNoLocalGames")}
            </p>
            <Hairline />
            <Link
              href="/"
              className="t-ui"
              style={{
                color: "var(--bc-accent)",
                textDecoration: "underline",
                textUnderlineOffset: 4,
              }}
            >
              {t("address.playSomeGames")} →
            </Link>
          </section>
        ) : (
          <section
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 24,
              padding: "64px 24px",
            }}
          >
            <p
              className="t-label"
              style={{ color: "var(--bc-fg-whisper)" }}
            >
              {t("address.visitorLabel")}
            </p>
            <p
              className="t-tagline"
              style={{ textAlign: "center", margin: 0, maxWidth: 560 }}
            >
              {t("address.visitorPlaceholder")}
            </p>
            <Hairline />
            <code
              className="t-mono"
              style={{
                color: "var(--bc-fg-quiet)",
                background: "rgba(244, 238, 226, 0.04)",
                padding: "8px 12px",
                wordBreak: "break-all",
                maxWidth: 560,
              }}
            >
              {address}
            </code>
          </section>
        )}
      </div>
    </main>
  );
}
