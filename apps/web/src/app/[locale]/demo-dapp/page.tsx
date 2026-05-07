import type { Metadata } from "next";
import { DemoDappClient } from "@/components/demo-dapp/DemoDappClient";
import { getBackendPublicKeyBase58 } from "@/lib/mint-permit/permit-signer";

/**
 * Public demo dApp — third-party fiction proving the Personality SDK
 * works outside the B&C codebase. Resolves the trusted issuer pubkey
 * server-side (same as /discover/[address]) and hands it to the client
 * which performs the actual on-chain read via Umi.
 */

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

export default async function DemoDappPage() {
  const rpcUrl = resolveRpcUrl();
  const issuer = (() => {
    try {
      return getBackendPublicKeyBase58();
    } catch {
      return undefined;
    }
  })();

  return <DemoDappClient rpcUrl={rpcUrl} issuer={issuer} />;
}

export const metadata: Metadata = {
  title: "ChessGuild · Demo dApp · Powered by Blitz & Chill SDK",
  description:
    "Third-party demo — wallet → on-chain archetype → matched guild. 3 lines of SDK code, zero B&C API call.",
};
