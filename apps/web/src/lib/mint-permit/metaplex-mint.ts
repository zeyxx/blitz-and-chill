"use client";

/**
 * Metaplex Core mint — turns the backend permit into a Soulbound asset on
 * Solana. The user's wallet pays + signs the tx; the asset's address is a
 * fresh keypair generated client-side.
 *
 * The asset is made soulbound by attaching the `PermanentFreezeDelegate`
 * plugin with `frozen: true` and the user as the freeze authority — Metaplex
 * Core then refuses any transfer instruction for the lifetime of the asset.
 *
 * Provenance attributes (archetype, confidence, issuer, permit signature)
 * are stored on-chain via the `Attributes` plugin so any consumer can read
 * the cognitive identity without round-tripping through the Arweave URI.
 */

import { create } from "@metaplex-foundation/mpl-core";
import {
  createUmi as createBaseUmi,
} from "@metaplex-foundation/umi-bundle-defaults";
import {
  generateSigner,
  publicKey as toPublicKey,
} from "@metaplex-foundation/umi";
import { walletAdapterIdentity } from "@metaplex-foundation/umi-signer-wallet-adapters";
import type { WalletContextState } from "@solana/wallet-adapter-react";
import type { MintPermit } from "./permit-signer";

export interface MintTxResult {
  /** base58 transaction signature, suitable for explorer URLs. */
  signature: string;
  /** base58 address of the freshly created Core Asset. */
  assetAddress: string;
}

export type MintTxErrorKind =
  | "wallet_disconnected"
  | "user_rejected"
  | "insufficient_funds"
  | "rpc"
  | "timeout"
  | "unknown";

export class MetaplexMintError extends Error {
  constructor(public readonly kind: MintTxErrorKind, public readonly cause?: unknown) {
    super(kind);
    this.name = "MetaplexMintError";
  }
}

const USER_REJECT_PATTERNS = [
  "user rejected",
  "rejected by user",
  "user denied",
  "rejected the request",
  "transaction was not confirmed", // Phantom wording when user closes the popup
];

const INSUFFICIENT_FUNDS_PATTERNS = [
  "insufficient funds",
  "insufficient lamports",
  "0x1",
];

function classifyError(err: unknown): MintTxErrorKind {
  const message =
    err instanceof Error
      ? err.message.toLowerCase()
      : typeof err === "string"
      ? err.toLowerCase()
      : "";
  if (USER_REJECT_PATTERNS.some((p) => message.includes(p))) {
    return "user_rejected";
  }
  if (INSUFFICIENT_FUNDS_PATTERNS.some((p) => message.includes(p))) {
    return "insufficient_funds";
  }
  if (message.includes("timeout") || message.includes("timed out")) {
    return "timeout";
  }
  if (message.includes("fetch") || message.includes("network") || message.includes("rpc")) {
    return "rpc";
  }
  return "unknown";
}

/**
 * Build and submit the create transaction. Returns once the signature is
 * confirmed on devnet. The function is pure to the wallet+permit input —
 * idempotency is not guaranteed (calling it twice mints two assets).
 */
export async function mintCorePersonalityCard(args: {
  wallet: WalletContextState;
  rpcEndpoint: string;
  permit: MintPermit;
  permitSignatureBase58: string;
  metadataUri: string;
}): Promise<MintTxResult> {
  const { wallet, rpcEndpoint, permit, permitSignatureBase58, metadataUri } =
    args;

  if (!wallet.publicKey) {
    throw new MetaplexMintError("wallet_disconnected");
  }

  try {
    const umi = createBaseUmi(rpcEndpoint).use(walletAdapterIdentity(wallet));
    const asset = generateSigner(umi);

    const builder = create(umi, {
      asset,
      name: permit.archetype.name,
      uri: metadataUri,
      plugins: [
        {
          type: "Attributes",
          attributeList: [
            { key: "archetype", value: permit.archetype.id },
            {
              key: "confidence",
              value: permit.confidence.toFixed(3),
            },
            { key: "issuer", value: permit.issuer },
            { key: "permit_sig", value: permitSignatureBase58 },
            {
              key: "issued_at",
              value: String(permit.issuedAt),
            },
          ],
        },
        {
          type: "PermanentFreezeDelegate",
          frozen: true,
          authority: {
            type: "Address",
            address: toPublicKey(wallet.publicKey.toBase58()),
          },
        },
      ],
    });

    const result = await builder.sendAndConfirm(umi, {
      confirm: { commitment: "confirmed" },
    });

    // result.signature is a Uint8Array; bs58-encode for explorer linking.
    const { default: bs58 } = await import("bs58");
    const signature = bs58.encode(result.signature);

    return {
      signature,
      assetAddress: asset.publicKey.toString(),
    };
  } catch (err) {
    if (err instanceof MetaplexMintError) throw err;
    throw new MetaplexMintError(classifyError(err), err);
  }
}

/**
 * Solana explorer URL for a tx signature, parameterized by network.
 */
export function explorerUrl(
  signature: string,
  network: "devnet" | "mainnet-beta" | "testnet" = "devnet",
): string {
  const cluster =
    network === "mainnet-beta" ? "" : `?cluster=${network}`;
  return `https://explorer.solana.com/tx/${signature}${cluster}`;
}
