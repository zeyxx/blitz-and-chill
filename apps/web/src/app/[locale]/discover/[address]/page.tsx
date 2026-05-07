import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PersonalityBadge } from "@/components/PersonalityBadge";
import { getBackendPublicKeyBase58 } from "@/lib/mint-permit/permit-signer";
import { Logotype } from "@/components/brand";

/**
 * Public discover route — vitrine of the on-chain Personality primitive.
 *
 * Server Component: derives the trusted issuer pubkey + RPC endpoint from
 * env, hands them to the client `<PersonalityBadge>` which reads the asset
 * directly from Solana via Umi. No B&C API call — that is the whole point.
 */

const VALID_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function resolveNetwork(): "mainnet-beta" | "devnet" | "testnet" {
  const raw = (process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet").toLowerCase();
  if (raw === "mainnet-beta" || raw === "mainnet") return "mainnet-beta";
  if (raw === "testnet") return "testnet";
  return "devnet";
}

function resolveRpcUrl(): string {
  const override = process.env.NEXT_PUBLIC_SOLANA_RPC;
  if (override && override.startsWith("http")) return override;
  const network = resolveNetwork();
  if (network === "mainnet-beta") return "https://api.mainnet-beta.solana.com";
  if (network === "testnet") return "https://api.testnet.solana.com";
  return "https://api.devnet.solana.com";
}

interface DiscoverPageProps {
  params: Promise<{ locale: string; address: string }>;
}

export default async function DiscoverPage({ params }: DiscoverPageProps) {
  const { locale, address } = await params;
  const t = await getTranslations({ locale, namespace: "discover" });
  const rpcUrl = resolveRpcUrl();
  const issuer = (() => {
    try {
      return getBackendPublicKeyBase58();
    } catch {
      return undefined; // env not configured (e.g. preview deploy)
    }
  })();

  const valid = VALID_ADDRESS.test(address);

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
        flexDirection: "column",
        alignItems: "center",
        padding: "clamp(28px, 5vh, 56px) clamp(20px, 5vw, 48px)",
        gap: "clamp(24px, 4vh, 40px)",
      }}
    >
      <header style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <p className="t-label" style={{ margin: 0, color: "var(--bc-fg-whisper)" }}>
          {t("kicker")}
        </p>
        <h1 className="t-h2" style={{ margin: 0, textAlign: "center", maxWidth: 720 }}>
          {t("heading")}
        </h1>
      </header>

      <div style={{ width: "100%", maxWidth: 720 }}>
        {valid ? (
          <PersonalityBadge
            address={address}
            rpcUrl={rpcUrl}
            issuer={issuer}
            variant="full"
          />
        ) : (
          <article
            className="bc-brand bc-grain"
            style={{
              width: "100%",
              padding: "clamp(28px, 5%, 56px)",
              border: "1px solid var(--bc-rule)",
            }}
          >
            <p className="t-tagline" style={{ margin: 0 }}>
              {t("invalidAddress")}
            </p>
            <p
              className="t-mono"
              style={{ margin: "16px 0 0 0", color: "var(--bc-fg-whisper)", fontSize: 12 }}
            >
              {address}
            </p>
          </article>
        )}
      </div>

      <footer
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          marginTop: "auto",
          paddingTop: "clamp(16px, 3vh, 32px)",
        }}
      >
        <hr className="bc-hairline" aria-hidden="true" style={{ width: 48 }} />
        <p className="t-label" style={{ margin: 0, color: "var(--bc-fg-whisper)" }}>
          {t("footnote")}
        </p>
        <Logotype size={14} />
      </footer>
    </div>
  );
}

export async function generateMetadata({
  params,
}: DiscoverPageProps): Promise<Metadata> {
  const { address } = await params;
  const short = `${address.slice(0, 4)}…${address.slice(-4)}`;
  return {
    title: `Discover · ${short} — Blitz & Chill`,
    description:
      "Read this wallet's chess personality directly on-chain. No API call, no centralized read.",
  };
}
