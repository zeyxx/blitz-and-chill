import nacl from "tweetnacl";
import bs58 from "bs58";
import { canonicalize } from "./canonical-message";
import type { PersonalityResult } from "@blitzchill/shared";

export interface MintPermit {
  wallet: string;
  archetype: PersonalityResult["archetype"];
  confidence: number;
  uri: string;
  issuedAt: number;
  issuer: string;
}

export interface SignedPermit {
  permit: MintPermit;
  signatureBase58: string;
}

let _kp: nacl.SignKeyPair | null = null;

function loadKeypair(): nacl.SignKeyPair {
  if (_kp) return _kp;
  const envKey = process.env.BLITZCHILL_PERMIT_SECRET_KEY;
  if (envKey) {
    const secret = bs58.decode(envKey);
    if (secret.length !== 64) {
      throw new Error("BLITZCHILL_PERMIT_SECRET_KEY must decode to 64 bytes");
    }
    _kp = nacl.sign.keyPair.fromSecretKey(secret);
  } else {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "BLITZCHILL_PERMIT_SECRET_KEY required in production — oracle cannot operate with ephemeral keys"
      );
    }
    _kp = nacl.sign.keyPair();
  }
  return _kp;
}

export function getBackendPublicKeyBase58(): string {
  return bs58.encode(loadKeypair().publicKey);
}

export function signPermit(args: {
  wallet: string;
  personality: PersonalityResult;
  uri: string;
  issuedAt: number;
}): SignedPermit {
  const kp = loadKeypair();
  const permit: MintPermit = {
    wallet: args.wallet,
    archetype: args.personality.archetype,
    confidence: args.personality.confidence,
    uri: args.uri,
    issuedAt: args.issuedAt,
    issuer: bs58.encode(kp.publicKey),
  };
  const messageBytes = new TextEncoder().encode(canonicalize(permit));
  const sig = nacl.sign.detached(messageBytes, kp.secretKey);
  return { permit, signatureBase58: bs58.encode(sig) };
}

export function __resetSignerForTests() {
  _kp = null;
}
