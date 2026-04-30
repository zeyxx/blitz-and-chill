"use client";

import { useCallback, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import bs58 from "bs58";
import type { PlayerSignals } from "@blitzchill/shared";
import {
  buildClaim,
  canonicalize,
  type MintPermitClaim,
} from "@/lib/mint-permit/canonical-message";
import {
  getNonce,
  submitPermit,
  MintPermitError,
  type MintPermitClientError,
  type PermitResponse,
} from "@/lib/mint-permit/client";
import { useMintPermitStore } from "@/lib/mint-permit/permit-store";

export type MintPermitState =
  | { kind: "idle" }
  | { kind: "wallet-disconnected" }
  | { kind: "sign-message-unsupported" }
  | { kind: "fetching-nonce" }
  | { kind: "awaiting-signature" }
  | { kind: "submitting" }
  | { kind: "user-rejected" }
  | { kind: "success"; result: PermitResponse }
  | { kind: "error"; cause: MintPermitClientError };

export interface UseMintPermitResult {
  state: MintPermitState;
  /** Trigger the full flow. Safe to call repeatedly — earlier states are reset. */
  request: (signals: PlayerSignals) => Promise<void>;
  /** Reset to idle. Useful after success/error to allow another attempt. */
  reset: () => void;
}

const USER_REJECT_PATTERNS = [
  "user rejected",
  "user denied",
  "rejected by user",
  "rejected the request",
];

function isUserRejection(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return USER_REJECT_PATTERNS.some((p) => msg.includes(p));
}

export function useMintPermit(): UseMintPermitResult {
  const { publicKey, signMessage } = useWallet();
  const recordPermit = useMintPermitStore((s) => s.recordPermit);
  const [state, setState] = useState<MintPermitState>({ kind: "idle" });

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  const request = useCallback(
    async (signals: PlayerSignals) => {
      if (!publicKey) {
        setState({ kind: "wallet-disconnected" });
        return;
      }
      if (!signMessage) {
        setState({ kind: "sign-message-unsupported" });
        return;
      }

      const wallet = publicKey.toBase58();

      try {
        setState({ kind: "fetching-nonce" });
        const { nonce, exp } = await getNonce();

        const claim: MintPermitClaim = buildClaim({
          wallet,
          nonce,
          exp,
          signals,
        });
        const messageBytes = new TextEncoder().encode(canonicalize(claim));

        setState({ kind: "awaiting-signature" });
        let sigBytes: Uint8Array;
        try {
          sigBytes = await signMessage(messageBytes);
        } catch (err) {
          if (isUserRejection(err)) {
            setState({ kind: "user-rejected" });
            return;
          }
          throw err;
        }
        const signatureBase58 = bs58.encode(sigBytes);

        setState({ kind: "submitting" });
        const result = await submitPermit({ claim, signatureBase58 });

        recordPermit({
          permit: result.permit,
          signatureBase58: result.signatureBase58,
          uri: result.uri,
          receivedAt: Date.now(),
        });
        setState({ kind: "success", result });
      } catch (err) {
        if (err instanceof MintPermitError) {
          setState({ kind: "error", cause: err.cause });
          return;
        }
        setState({ kind: "error", cause: { kind: "network" } });
      }
    },
    [publicKey, signMessage, recordPermit],
  );

  return useMemo(() => ({ state, request, reset }), [state, request, reset]);
}
