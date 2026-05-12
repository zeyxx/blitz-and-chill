"use client";

import { useCallback, useState } from "react";
import {
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import {
  mintCorePersonalityCard,
  MetaplexMintError,
  explorerUrl,
  type MintTxErrorKind,
  type MintTxResult,
} from "@/lib/mint-permit/metaplex-mint";
import type { MintPermit } from "@/lib/mint-permit/permit-signer";
import { trackEvent } from "@/lib/analytics/track";

export type MetaplexMintState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "confirmed"; result: MintTxResult; explorerUrl: string }
  | { kind: "error"; reason: MintTxErrorKind };

export interface UseMetaplexMintResult {
  state: MetaplexMintState;
  mint: (args: {
    permit: MintPermit;
    permitSignatureBase58: string;
    metadataUri: string;
  }) => Promise<void>;
  reset: () => void;
}

function resolveNetwork(): "devnet" | "mainnet-beta" | "testnet" {
  const raw = (
    process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet"
  ).toLowerCase();
  if (raw === "mainnet" || raw === "mainnet-beta") return "mainnet-beta";
  if (raw === "testnet") return "testnet";
  return "devnet";
}

/**
 * Drives the on-chain mint phase. State machine:
 *
 *   idle
 *     └─ mint() ──► submitting (Phantom popup + tx confirm)
 *                     ├─ ok ──► confirmed(result, explorerUrl)
 *                     └─ ko ──► error(reason)
 *
 * The "submitting" state covers both wallet signing and confirmation in one
 * label to keep the ceremony copy honest — we don't actually have a
 * sub-event between Phantom approval and finalization.
 */
export function useMetaplexMint(): UseMetaplexMintResult {
  const wallet = useWallet();
  const { connection } = useConnection();
  const [state, setState] = useState<MetaplexMintState>({ kind: "idle" });

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  const mint = useCallback(
    async (args: {
      permit: MintPermit;
      permitSignatureBase58: string;
      metadataUri: string;
    }) => {
      const network = resolveNetwork();
      try {
        setState({ kind: "submitting" });
        const result = await mintCorePersonalityCard({
          wallet,
          rpcEndpoint: connection.rpcEndpoint,
          permit: args.permit,
          permitSignatureBase58: args.permitSignatureBase58,
          metadataUri: args.metadataUri,
        });
        setState({
          kind: "confirmed",
          result,
          explorerUrl: explorerUrl(result.signature, network),
        });
        trackEvent("mint_completed", { archetype: args.permit.archetype.id });
        // Fire-and-forget: index card in tribe DB (non-blocking, verified server-side)
        fetch("/api/tribe/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            permit: args.permit,
            permitSig: args.permitSignatureBase58,
            assetAddress: result.assetAddress,
          }),
        }).catch(() => {}); // never surface registration errors in mint UX
      } catch (err) {
        if (err instanceof MetaplexMintError) {
          setState({ kind: "error", reason: err.kind });
          return;
        }
        setState({ kind: "error", reason: "unknown" });
      }
    },
    [wallet, connection],
  );

  return { state, mint, reset };
}
