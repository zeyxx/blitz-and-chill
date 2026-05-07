"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { Link } from "@/i18n/navigation";
import { PersonalityBadge } from "@/components/PersonalityBadge";

/**
 * Navbar slot — when a wallet is connected, surface the user's Personality
 * Card as a compact pill that links to their public /discover page. Quietly
 * absent when no wallet or no card on-chain. Fetches the trusted oracle
 * pubkey once via /api/mint-permit/issuer (cached 5min server-side).
 */

function resolveRpcUrl(): string {
  const override = process.env.NEXT_PUBLIC_SOLANA_RPC;
  if (override && override.startsWith("http")) return override;
  const network = (process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet").toLowerCase();
  if (network === "mainnet-beta" || network === "mainnet") {
    return "https://api.mainnet-beta.solana.com";
  }
  if (network === "testnet") return "https://api.testnet.solana.com";
  return "https://api.devnet.solana.com";
}

export default function NavbarPersonality() {
  const { publicKey, connected } = useWallet();
  const [issuer, setIssuer] = useState<string | null>(null);
  const [rpcUrl] = useState<string>(() => resolveRpcUrl());

  useEffect(() => {
    if (!connected) return;
    if (issuer) return;
    let cancelled = false;
    fetch("/api/mint-permit/issuer")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.issuer) return;
        setIssuer(data.issuer);
      })
      .catch(() => {
        /* silent — the badge will fall back to no-issuer-filter and may show fakes */
      });
    return () => {
      cancelled = true;
    };
  }, [connected, issuer]);

  if (!connected || !publicKey) return null;
  const address = publicKey.toBase58();

  return (
    <Link
      href={`/discover/${address}`}
      className="hidden lg:inline-flex"
      style={{ textDecoration: "none" }}
      aria-label="View your Personality Card"
    >
      <PersonalityBadge
        address={address}
        rpcUrl={rpcUrl}
        issuer={issuer ?? undefined}
        variant="compact"
      />
    </Link>
  );
}
