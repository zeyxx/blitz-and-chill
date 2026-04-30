"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "@/i18n/navigation";
import { MintCeremony, type CeremonyState } from "@/components/MintCeremony";
import { useMintPermit } from "@/hooks/useMintPermit";
import { useLocalGamesStore } from "@/lib/chess-personality/local-games/store";
import { computeLocalSignals } from "@/lib/chess-personality/client-signals";

/**
 * Map the internal useMintPermit state to the visible ceremony state. The
 * ceremony has one fewer state than the hook (we collapse user-rejected and
 * sign-message-unsupported into `error` with custom copy).
 */
function mapHookToCeremony(kind: ReturnType<typeof useMintPermit>["state"]["kind"]): CeremonyState {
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
      return "success";
    case "user-rejected":
    case "sign-message-unsupported":
    case "error":
      return "error";
    default:
      return "idle";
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
    `nonce: …`,
    `issued: …`,
  ];
  return lines.join("\n");
}

export default function MintPage() {
  const t = useTranslations("mint");
  const router = useRouter();
  const { publicKey, wallet, wallets, select, connect } = useWallet();
  const games = useLocalGamesStore((s) => s.games);
  const { state, request, reset } = useMintPermit();

  const signals = useMemo(() => computeLocalSignals(games), [games]);

  const ceremonyState = mapHookToCeremony(state.kind);

  // The Solana wallet adapter does not synchronously update `wallet` after
  // `select(...)` — calling `connect()` in the same tick raises
  // WalletNotSelectedError. We mark the intent and let an effect fire connect
  // once the adapter has actually transitioned.
  const pendingConnectRef = useRef(false);

  useEffect(() => {
    if (!pendingConnectRef.current) return;
    if (!wallet) return;
    pendingConnectRef.current = false;
    connect().catch(() => {
      /* user rejection / extension absent — surfaced by useMintPermit when re-attempting */
    });
  }, [wallet, connect]);

  const handleIdleAction = useCallback(() => {
    if (!publicKey) {
      if (wallet) {
        connect().catch(() => {
          /* see effect above */
        });
        return;
      }
      const first = wallets?.[0]?.adapter.name;
      if (first) {
        pendingConnectRef.current = true;
        select(first);
      }
      return;
    }
    void request(signals);
  }, [publicKey, wallet, request, signals, wallets, select, connect]);

  const handleViewCard = useCallback(() => {
    if (publicKey) {
      router.push(`/personality/${publicKey.toBase58()}`);
    }
  }, [publicKey, router]);

  const idleSubOverride = !publicKey
    ? undefined
    : signals.gamesAnalyzed < 5
    ? t("guards.notEnoughGames", { count: signals.gamesAnalyzed })
    : t("states.idle.readySub");

  const idleCtaLabel = !publicKey
    ? undefined
    : signals.gamesAnalyzed < 5
    ? t("actions.playMore")
    : t("actions.affixSeal");

  const errorMessage = (() => {
    if (state.kind === "user-rejected") return t("errors.userRejected");
    if (state.kind === "sign-message-unsupported") return t("errors.signMessageUnsupported");
    if (state.kind !== "error") return undefined;
    switch (state.cause.kind) {
      case "claim_expired":
        return t("errors.claimExpired");
      case "nonce_invalid":
        return t("errors.nonceInvalid");
      case "signature_invalid":
        return t("errors.signatureInvalid");
      case "gate_failed":
        return state.cause.reason === "insufficient_attested_games"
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
        return t("errors.serverGeneric", { status: state.cause.status });
      default:
        return t("errors.unknown");
    }
  })();

  const claimPreview = ceremonyState === "awaiting"
    ? buildClaimPreview({
        archetypeId: state.kind === "success" ? state.result.permit.archetype.id : undefined,
        games: signals.gamesAnalyzed,
        confidence: undefined,
      })
    : undefined;

  // The action button is also the "retry" trigger on error.
  const handleReset = () => {
    reset();
  };

  return (
    <MintCeremony
      state={ceremonyState}
      claimPreview={claimPreview}
      errorMessage={errorMessage}
      idleSubOverride={idleSubOverride}
      idleCtaLabel={idleCtaLabel}
      onConnect={handleIdleAction}
      onViewCard={handleViewCard}
      onReset={handleReset}
    />
  );
}
