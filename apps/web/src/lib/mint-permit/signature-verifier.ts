import nacl from "tweetnacl";
import bs58 from "bs58";
import { canonicalize, type MintPermitClaim } from "./canonical-message";

export function verifyWalletSignature(args: {
  claim: MintPermitClaim;
  signatureBase58: string;
}): boolean {
  let publicKeyBytes: Uint8Array;
  let signatureBytes: Uint8Array;
  try {
    publicKeyBytes = bs58.decode(args.claim.wallet);
    signatureBytes = bs58.decode(args.signatureBase58);
  } catch {
    return false;
  }
  if (publicKeyBytes.length !== 32) return false;
  if (signatureBytes.length !== 64) return false;

  const messageBytes = new TextEncoder().encode(canonicalize(args.claim));
  return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
}
