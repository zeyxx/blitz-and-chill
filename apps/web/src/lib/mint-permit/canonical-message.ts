import type { PlayerSignals } from "@blitzchill/shared";

export interface MintPermitClaim {
  purpose: "blitzchill-mint-permit";
  wallet: string;
  nonce: string;
  exp: number;
  signals: PlayerSignals;
}

export interface SignedClaim {
  claim: MintPermitClaim;
  signatureBase58: string;
}

export function canonicalize(value: unknown): string {
  return JSON.stringify(sortKeysDeep(value));
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      out[k] = sortKeysDeep((value as Record<string, unknown>)[k]);
    }
    return out;
  }
  return value;
}

export function buildClaim(args: {
  wallet: string;
  nonce: string;
  exp: number;
  signals: PlayerSignals;
}): MintPermitClaim {
  return {
    purpose: "blitzchill-mint-permit",
    wallet: args.wallet,
    nonce: args.nonce,
    exp: args.exp,
    signals: args.signals,
  };
}
