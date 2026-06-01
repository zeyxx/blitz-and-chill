import type { MintPermit } from "./permit-signer";
import { CARD_SCHEMA_VERSION } from "./metadata";

export interface CoreAttribute {
  key: string;
  value: string;
}

/**
 * On-chain Attributes-plugin entries for the soulbound Personality Card.
 *
 * `confidence` keeps its key name and a [0,1] float string for byte-compat with
 * the SDK reader (personality-sdk/read.ts uses Number.parseFloat). Its SEMANTICS
 * are sample-size adequacy, NOT a humanity score — see metadata.ts
 * sampleAdequacyBucket. `schema_version` (card/v2) lets consumers distinguish
 * recalibrated v2 cards from legacy v1 mints.
 *
 * Pure + free of the umi/web3 graph so it is unit-testable in isolation.
 */
export function buildOnChainAttributes(
  permit: MintPermit,
  permitSignatureBase58: string,
): CoreAttribute[] {
  return [
    { key: "archetype", value: permit.archetype.id },
    { key: "confidence", value: permit.confidence.toFixed(3) },
    { key: "schema_version", value: CARD_SCHEMA_VERSION },
    { key: "issuer", value: permit.issuer },
    { key: "permit_sig", value: permitSignatureBase58 },
    { key: "issued_at", value: String(permit.issuedAt) },
  ];
}
