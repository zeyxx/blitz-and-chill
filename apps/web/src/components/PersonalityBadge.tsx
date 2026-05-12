"use client";

import { useEffect, useState } from "react";
import {
  readPersonalityByOwner,
  type PersonalityAttestation,
} from "@/lib/personality-sdk";
import { useTranslations } from "next-intl";

type FetchState =
  | { kind: "loading" }
  | { kind: "ok"; data: PersonalityAttestation }
  | { kind: "empty" }
  | { kind: "error"; message: string };

export interface PersonalityBadgeProps {
  /** Wallet address (base58) to resolve. */
  address: string;
  /** Solana RPC URL (any cluster). */
  rpcUrl: string;
  /**
   * Oracle pubkey to trust as issuer (base58). Strongly recommended —
   * without it, attackers can mint fake archetype attestations under
   * their own keys.
   */
  issuer?: string;
  /** "compact" inline pill, "full" Forest Evening card. Default "compact". */
  variant?: "compact" | "full";
}

function shorten(addr: string): string {
  return addr.length > 10 ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : addr;
}

function confidenceWord(c: number): string {
  if (c < 0.6) return "sketched";
  if (c < 0.9) return "revealed";
  return "affirmed";
}

export function PersonalityBadge({
  address,
  rpcUrl,
  issuer,
  variant = "compact",
}: PersonalityBadgeProps) {
  const [state, setState] = useState<FetchState>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    readPersonalityByOwner(rpcUrl, address, { issuer })
      .then((data) => {
        if (cancelled) return;
        setState(data ? { kind: "ok", data } : { kind: "empty" });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "rpc error";
        setState({ kind: "error", message });
      });
    return () => {
      cancelled = true;
    };
  }, [address, rpcUrl, issuer]);

  if (variant === "compact") {
    return <CompactBadge address={address} state={state} />;
  }
  return <FullBadge address={address} state={state} />;
}

/* ============================================================
   Compact — single-row pill, ~auto width, embeddable anywhere.
   ============================================================ */

function CompactBadge({ address, state }: { address: string; state: FetchState }) {
  const base: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 12px",
    background: "var(--bc-forest-700, #2A3A30)",
    color: "var(--bc-cream-50, #F4EEE2)",
    border: "1px solid var(--bc-amber-500, #C89B5E)",
    borderRadius: 0,
    fontFamily: "var(--bc-font-ui, system-ui), system-ui",
    fontSize: 12,
    letterSpacing: "0.04em",
  };

  if (state.kind === "loading") {
    return (
      <span className="bc-brand" style={{ ...base, opacity: 0.6 }}>
        <span style={{ width: 6, height: 6, background: "var(--bc-amber-500)", borderRadius: "50%" }} />
        loading {shorten(address)}
      </span>
    );
  }
  if (state.kind === "empty") {
    return (
      <span
        className="bc-brand"
        style={{ ...base, color: "var(--bc-fg-quiet, rgba(244,238,226,0.6))" }}
      >
        no card · {shorten(address)}
      </span>
    );
  }
  if (state.kind === "error") {
    return (
      <span className="bc-brand" style={{ ...base, color: "#C89B5E" }}>
        rpc error · {shorten(address)}
      </span>
    );
  }
  const { data } = state;
  return (
    <span className="bc-brand" style={base}>
      <strong
        style={{
          fontFamily: "var(--bc-font-display, Georgia), Georgia",
          fontStyle: "italic",
          fontWeight: 500,
          color: "var(--bc-amber-500, #C89B5E)",
          letterSpacing: "0",
        }}
      >
        {data.archetypeName ?? data.archetype}
      </strong>
      <span style={{ opacity: 0.7 }}>
        · {Math.round(data.confidence * 100)}% {confidenceWord(data.confidence)}
      </span>
    </span>
  );
}

/* ============================================================
   Full — Forest Evening card variant. Hero archetype + tagline
   + provenance footer. Designed for /discover/[address].
   ============================================================ */

function FullBadge({ address, state }: { address: string; state: FetchState }) {
  const wrap: React.CSSProperties = {
    width: "100%",
    maxWidth: 720,
    padding: "clamp(28px, 5%, 56px)",
    background: "var(--bc-forest-950, #0F1410)",
    color: "var(--bc-cream-50, #F4EEE2)",
    border: "1px solid var(--bc-rule, rgba(244,238,226,0.10))",
    fontFamily: "var(--bc-font-ui, system-ui), system-ui",
  };

  const tArchetype = useTranslations("archetype");

  if (state.kind === "loading") {
    return (
      <article className="bc-brand bc-grain" style={wrap}>
        <p className="t-tagline" style={{ margin: 0, opacity: 0.7 }}>
          Reading on-chain attestation for {shorten(address)}…
        </p>
      </article>
    );
  }
  if (state.kind === "empty") {
    return (
      <article className="bc-brand bc-grain" style={wrap}>
        <p className="t-tagline" style={{ margin: 0 }}>
          No Personality Card found for this wallet.
        </p>
        <p className="t-label" style={{ margin: "16px 0 0 0", color: "var(--bc-fg-whisper)" }}>
          {shorten(address)}
        </p>
      </article>
    );
  }
  if (state.kind === "error") {
    return (
      <article className="bc-brand bc-grain" style={wrap}>
        <p className="t-tagline" style={{ margin: 0 }}>
          The Solana RPC could not be reached.
        </p>
        <p className="t-label" style={{ margin: "16px 0 0 0", color: "var(--bc-fg-whisper)" }}>
          {state.message}
        </p>
      </article>
    );
  }

  const { data } = state;
  const issued = new Date(data.issuedAt).toISOString().slice(0, 10);

  return (
    <article className="bc-brand bc-grain" style={wrap}>
      <h2 className="t-hero" style={{ margin: 0, fontSize: "clamp(40px, 6vw, 72px)" }}>
        {data.archetypeName ?? data.archetype}
      </h2>
      <p className="t-tagline" style={{ margin: "16px 0 0 0" }}>
        {tArchetype(`${data.archetype}.tagline`)}
      </p>

      <hr
        className="bc-hairline"
        aria-hidden="true"
        style={{ margin: "clamp(28px, 5%, 48px) 0 24px 0" }}
      />

      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: "20px 32px",
          margin: 0,
        }}
      >
        <BadgeStat
          label="Confidence"
          value={`${Math.round(data.confidence * 100)}% ${confidenceWord(data.confidence)}`}
        />
        <BadgeStat label="Issued" value={issued} />
        <BadgeStat label="Owner" value={shorten(data.owner)} />
        <BadgeStat label="Asset" value={shorten(data.assetAddress)} />
        <BadgeStat label="Issuer" value={shorten(data.issuer)} />
      </dl>
    </article>
  );
}

function BadgeStat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <dt className="t-label" style={{ margin: 0, color: "var(--bc-fg-quiet)" }}>
        {label}
      </dt>
      <dd
        className="t-mono"
        style={{ margin: 0, fontSize: 14, color: "var(--bc-cream-50)" }}
      >
        {value}
      </dd>
    </div>
  );
}
