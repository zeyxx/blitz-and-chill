"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "@/i18n/navigation";
import { MintCeremony, type CeremonyState } from "@/components/MintCeremony";
import { useMintPermit } from "@/hooks/useMintPermit";
import { useMetaplexMint } from "@/hooks/useMetaplexMint";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { computeLocalSignals } from "@/lib/chess-personality/client-signals";
import type { MintTxErrorKind } from "@/lib/mint-permit/metaplex-mint";

/**
 * Map permit-hook state -> ceremony state for phase 1 (off-chain attestation).
 * Phase 2 (on-chain mint) overrides this in mergeStates() below.
 */
function mapPermitHookToCeremony(
  kind: ReturnType<typeof useMintPermit>["state"]["kind"],
): CeremonyState {
  switch (kind) {
    case "idle":
    case "wallet-disconnected":
      return "idle";
    case "fetching-nonce":
      return "fetching";
    case "awaiting-signature":
      return "awaiting";
    case "submitting":
      return "submitting";
    case "success":
      return "success"; // intermediate; mergeStates will switch to chain-idle
    case "user-rejected":
    case "sign-message-unsupported":
    case "error":
      return "error";
    default:
      return "idle";
  }
}

function mapChainErrorToMessage(
  reason: MintTxErrorKind,
  t: ReturnType<typeof useTranslations<"mint">>,
): string {
  switch (reason) {
    case "wallet_disconnected":
      return t("onchainErrors.walletDisconnected");
    case "user_rejected":
      return t("onchainErrors.userRejected");
    case "insufficient_funds":
      return t("onchainErrors.insufficientFunds");
    case "rpc":
      return t("onchainErrors.rpc");
    case "timeout":
      return t("onchainErrors.timeout");
    case "unknown":
    default:
      return t("onchainErrors.unknown");
  }
}

function buildClaimPreview(opts: {
  archetypeId?: string;
  games?: number;
  confidence?: number;
}): string {
  const lines = [
    "blitz-and-chill · attestation v1",
    `archetype: ${opts.archetypeId ?? "—"}`,
    `games: ${opts.games ?? 0}`,
    `confidence: ${
      opts.confidence == null
        ? "—"
        : opts.confidence < 0.6
        ? "esquisse"
        : opts.confidence < 0.9
        ? "révélé"
        : "affirmé"
    }`,
    "nonce: …",
    "issued: …",
  ];
  return lines.join("\n");
}

export default function MintPage() {
  const t = useTranslations("mint");
  const router = useRouter();
  const { publicKey, wallet, wallets, select, connect } = useWallet();
  const games = useLocalGamesStore((s) => s.games);
  const permitHook = useMintPermit();
  const chainHook = useMetaplexMint();

  const signals = useMemo(() => computeLocalSignals(games), [games]);

  // Wallet adapter does not synchronously update `wallet` after `select(...)`,
  // so we defer connect() to a useEffect that fires once `wallet` lands.
  const pendingConnectRef = useRef(false);
  useEffect(() => {
    if (!pendingConnectRef.current) return;
    if (!wallet) return;
    pendingConnectRef.current = false;
    connect().catch(() => {
      /* user rejection / extension absent */
    });
  }, [wallet, connect]);

  const handleIdleAction = useCallback(() => {
    if (!publicKey) {
      if (wallet) {
        connect().catch(() => {});
        return;
      }
      const first = wallets?.[0]?.adapter.name;
      if (first) {
        pendingConnectRef.current = true;
        select(first);
      }
      return;
    }
    void permitHook.request(signals);
  }, [publicKey, wallet, permitHook, signals, wallets, select, connect]);

  const handleMintOnChain = useCallback(() => {
    if (permitHook.state.kind !== "success") return;
    const { permit, signatureBase58, uri } = permitHook.state.result;
    void chainHook.mint({
      permit,
      permitSignatureBase58: signatureBase58,
      metadataUri: uri,
    });
  }, [permitHook.state, chainHook]);

  const handleViewCard = useCallback(() => {
    if (publicKey) {
      router.push(`/personality/${publicKey.toBase58()}`);
    }
  }, [publicKey, router]);

  // On chain-error, only reset the chain phase — the permit is still valid
  // and re-running Phase 1 would burn a fresh nonce + hit the 1/h wallet
  // rate-limiter unnecessarily. Phase 1 errors do reset both since the
  // permit machinery itself failed.
  const handleResetChain = useCallback(() => {
    chainHook.reset();
  }, [chainHook]);

  const handleResetAll = useCallback(() => {
    chainHook.reset();
    permitHook.reset();
  }, [chainHook, permitHook]);

  // -------- compose the unified ceremony state --------

  const ceremonyState = ((): CeremonyState => {
    // Phase 2 takes precedence once we have a permit success.
    if (permitHook.state.kind === "success") {
      switch (chainHook.state.kind) {
        case "submitting":
          return "chain-submitting";
        case "confirmed":
          return "chain-confirmed";
        case "error":
          return "chain-error";
        case "idle":
        default:
          return "chain-idle";
      }
    }
    return mapPermitHookToCeremony(permitHook.state.kind);
  })();

  // -------- contextual copy --------

  const idleSubOverride =
    ceremonyState !== "idle"
      ? undefined
      : !publicKey
      ? undefined
      : signals.gamesAnalyzed < 5
      ? t("guards.notEnoughGames", { count: signals.gamesAnalyzed })
      : t("states.idle.readySub");

  const idleCtaLabel =
    ceremonyState !== "idle"
      ? undefined
      : !publicKey
      ? undefined
      : signals.gamesAnalyzed < 5
      ? t("actions.playMore")
      : t("actions.affixSeal");

  const errorMessage = (() => {
    if (ceremonyState === "chain-error" && chainHook.state.kind === "error") {
      return mapChainErrorToMessage(chainHook.state.reason, t);
    }
    if (permitHook.state.kind === "user-rejected") return t("errors.userRejected");
    if (permitHook.state.kind === "sign-message-unsupported")
      return t("errors.signMessageUnsupported");
    if (permitHook.state.kind !== "error") return undefined;
    switch (permitHook.state.cause.kind) {
      case "claim_expired":
        return t("errors.claimExpired");
      case "nonce_invalid":
        return t("errors.nonceInvalid");
      case "signature_invalid":
        return t("errors.signatureInvalid");
      case "gate_failed":
        return permitHook.state.cause.reason === "insufficient_attested_games"
          ? t("errors.notEnoughGames")
          : t("errors.noClassification");
      case "rate_limited_ip":
        return t("errors.rateLimitedIp");
      case "rate_limited_wallet":
        return t("errors.rateLimitedWallet");
      case "upload_failed":
        return t("errors.uploadFailed");
      case "network":
        return t("errors.network");
      case "malformed_body":
        return t("errors.malformedBody");
      case "server":
        return t("errors.serverGeneric", {
          status: permitHook.state.cause.status,
        });
      default:
        return t("errors.unknown");
    }
  })();

  const claimPreview =
    ceremonyState === "awaiting"
      ? buildClaimPreview({
          archetypeId: undefined,
          games: signals.gamesAnalyzed,
          confidence: undefined,
        })
      : undefined;

  const explorerUrl =
    chainHook.state.kind === "confirmed"
      ? chainHook.state.explorerUrl
      : undefined;

  return (
    <MintCeremony
      state={ceremonyState}
      claimPreview={claimPreview}
      errorMessage={errorMessage}
      idleSubOverride={idleSubOverride}
      idleCtaLabel={idleCtaLabel}
      explorerUrl={explorerUrl}
      onConnect={handleIdleAction}
      onMintOnChain={handleMintOnChain}
      onViewCard={handleViewCard}
      onReset={
        ceremonyState === "chain-error" ? handleResetChain : handleResetAll
      }
    />
  );
}
