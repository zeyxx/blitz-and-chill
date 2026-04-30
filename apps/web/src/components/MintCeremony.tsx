"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Logotype } from "@/components/brand";

/**
 * The seven states drive the entire visible frame: title, subtitle, indicator
 * and the single permitted action. Each state is the complete UI; we never
 * paint partial chrome. Pacing axiom A6 lives in the parent — this component
 * just renders the snapshot.
 */
export type CeremonyState =
  // Phase 1 — permit ceremony
  | "idle"
  | "connecting"
  | "fetching"
  | "awaiting"
  | "submitting"
  | "success"
  | "error"
  // Phase 2 — on-chain mint ceremony (after the permit is obtained)
  | "chain-idle"
  | "chain-submitting"
  | "chain-confirmed"
  | "chain-error";

interface MintCeremonyProps {
  state: CeremonyState;
  /** Plain-text preview of the canonical claim shown on `awaiting`. */
  claimPreview?: string;
  /** Friendly error message (FR canonical) — only meaningful on `error`. */
  errorMessage?: string;
  /**
   * Override the idle subtitle. The page differentiates "wallet not connected"
   * vs "ready to sign" — both use the same ceremony state but different copy.
   */
  idleSubOverride?: string;
  /** Override the idle CTA label, e.g. "Apposer un sceau" once wallet ready. */
  idleCtaLabel?: string;
  /** Solana explorer URL for the confirmed mint (chain-confirmed state). */
  explorerUrl?: string;
  onConnect?: () => void;
  onMintOnChain?: () => void;
  onViewCard?: () => void;
  onReset?: () => void;
}

/* ----------------------------- indicators -------------------------------- */

function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        animation: "bc-spin 1.4s linear infinite",
        color: "var(--bc-accent)",
      }}
    >
      <path d="M21 12a9 9 0 1 1-6.22-8.56" />
    </svg>
  );
}

function Pulse() {
  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        width: 10,
        height: 10,
      }}
      aria-hidden="true"
    >
      <span
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: "var(--bc-accent)",
        }}
      />
      <span
        style={{
          position: "absolute",
          inset: -6,
          borderRadius: "50%",
          border: "1px solid var(--bc-accent)",
          animation:
            "bc-pulse 1.6s cubic-bezier(0.22, 0.61, 0.36, 1) infinite",
        }}
      />
    </span>
  );
}

function CheckMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--bc-accent)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function CrossMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--bc-accent)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function StateIndicator({ state }: { state: CeremonyState }) {
  switch (state) {
    case "connecting":
    case "fetching":
    case "submitting":
    case "chain-submitting":
      return <Spinner />;
    case "awaiting":
      return <Pulse />;
    case "success":
    case "chain-confirmed":
      return <CheckMark />;
    case "error":
    case "chain-error":
      return <CrossMark />;
    default:
      return (
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "var(--bc-fg-whisper)",
            display: "inline-block",
          }}
        />
      );
  }
}

/* -------------------------------- view ----------------------------------- */

export const MintCeremony = ({
  state,
  claimPreview,
  errorMessage,
  idleSubOverride,
  idleCtaLabel,
  explorerUrl,
  onConnect,
  onMintOnChain,
  onViewCard,
  onReset,
}: MintCeremonyProps) => {
  const t = useTranslations("mint");

  const title = t(`states.${state}.title`);
  const sub = (() => {
    if ((state === "error" || state === "chain-error") && errorMessage) {
      return errorMessage;
    }
    if (state === "idle" && idleSubOverride) return idleSubOverride;
    return t(`states.${state}.sub`);
  })();

  const action: ReactNode = (() => {
    switch (state) {
      case "idle":
        return (
          <button
            type="button"
            className="bc-btn-solid"
            onClick={onConnect}
          >
            {idleCtaLabel ?? t("actions.connect")}
          </button>
        );
      case "chain-idle":
        return (
          <button
            type="button"
            className="bc-btn-solid"
            onClick={onMintOnChain}
          >
            {t("actions.mintOnChain")}
          </button>
        );
      case "chain-submitting":
        return (
          <span
            className="t-label"
            style={{ color: "var(--bc-fg-whisper)" }}
          >
            {t("actions.noNeedToWatch")}
          </span>
        );
      case "chain-confirmed":
        return (
          <div
            style={{
              display: "flex",
              gap: 14,
              alignItems: "center",
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            {onViewCard && (
              <button
                type="button"
                className="bc-btn-solid"
                onClick={onViewCard}
              >
                {t("actions.viewCard")}
              </button>
            )}
            {explorerUrl && (
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bc-btn-ghost"
                style={{ textDecoration: "underline" }}
              >
                {t("actions.openExplorer")}
              </a>
            )}
          </div>
        );
      case "chain-error":
        return (
          <button
            type="button"
            className="bc-btn-solid"
            onClick={onReset}
          >
            {t("actions.retry")}
          </button>
        );
      case "awaiting":
        return (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
            }}
          >
            {claimPreview && (
              <pre
                className="t-mono"
                style={{
                  background: "rgba(244, 238, 226, 0.04)",
                  padding: "16px 20px",
                  margin: 0,
                  borderLeft: "1px solid var(--bc-accent)",
                  maxWidth: 520,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  textAlign: "left",
                  fontSize: 11,
                  color: "var(--bc-fg-quiet)",
                }}
              >
                {claimPreview}
              </pre>
            )}
            <span
              className="t-label"
              style={{ color: "var(--bc-fg-whisper)" }}
            >
              {t("actions.phantomWaiting")}
            </span>
          </div>
        );
      case "success":
        return (
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {onViewCard && (
              <button
                type="button"
                className="bc-btn-solid"
                onClick={onViewCard}
              >
                {t("actions.viewCard")}
              </button>
            )}
            {onReset && (
              <button
                type="button"
                className="bc-btn-ghost"
                onClick={onReset}
              >
                {t("actions.restart")}
              </button>
            )}
          </div>
        );
      case "error":
        return (
          <button
            type="button"
            className="bc-btn-solid"
            onClick={onReset}
          >
            {t("actions.retry")}
          </button>
        );
      case "connecting":
      case "fetching":
      case "submitting":
        return (
          <span
            className="t-label"
            style={{ color: "var(--bc-fg-whisper)" }}
          >
            {t("actions.noNeedToWatch")}
          </span>
        );
      default:
        return null;
    }
  })();

  return (
    <section
      className="bc-brand bc-grain"
      style={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "96px 32px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        className="t-label"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 48,
        }}
      >
        <StateIndicator state={state} />
        <span>{t(`states.${state}.label`)}</span>
      </div>

      <h1
        className="t-display"
        style={{
          margin: 0,
          textAlign: "center",
          maxWidth: 760,
          color: "var(--bc-fg)",
        }}
      >
        {title}
      </h1>

      <p
        className="t-confidence"
        style={{
          margin: "28px 0 0",
          textAlign: "center",
          maxWidth: 560,
        }}
      >
        {sub}
      </p>

      <hr
        className="bc-hairline"
        aria-hidden="true"
        style={{ marginTop: 48 }}
      />

      <div
        style={{
          marginTop: 32,
          minHeight: 48,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {action}
      </div>

      <div
        className="t-label"
        style={{
          position: "absolute",
          bottom: 24,
          left: 0,
          right: 0,
          textAlign: "center",
          color: "var(--bc-fg-whisper)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
        }}
      >
        <span>{t("absences")}</span>
      </div>

      <div
        style={{
          position: "absolute",
          right: 32,
          bottom: 24,
          display: "none",
        }}
      >
        <Logotype size={16} />
      </div>
    </section>
  );
};
