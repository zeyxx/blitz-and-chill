import { NextResponse } from "next/server";
import { getBackendPublicKeyBase58 } from "@/lib/mint-permit/permit-signer";

export const runtime = "nodejs";

/**
 * GET /api/mint-permit/issuer
 *
 * Returns the Ed25519 public key (base58) of the Mint Permit oracle that
 * signs Personality Card attestations. Public read, no auth — this is the
 * trust anchor for any consumer that wants to filter on-chain assets to
 * the ones we actually issued.
 *
 * Cached for 5 minutes — the issuer key rotates rarely (V1.1 KMS migration).
 */
export async function GET() {
  try {
    const issuer = getBackendPublicKeyBase58();
    return NextResponse.json(
      { issuer, network: process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "devnet" },
      {
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=300",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  } catch {
    return NextResponse.json({ error: "issuer key not configured" }, { status: 503 });
  }
}
