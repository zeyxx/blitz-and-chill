"use client";

/**
 * Demo dApp — fictional "ChessGuild" that consumes the Blitz & Chill
 * Personality SDK to gate guild membership by chess archetype.
 *
 * This is intentionally styled with system fonts and a distinct color
 * palette so judges see that the SDK works *outside* the B&C design
 * system. Any third-party dapp can integrate the same way.
 *
 * The actual SDK integration is 3 lines of code (see snippet at bottom).
 * Everything else is wallet boilerplate that any Solana dapp already has.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import type { WalletName } from "@solana/wallet-adapter-base";
import {
  readPersonalityByOwner,
  type PersonalityAttestation,
} from "@/lib/personality-sdk";
import { ARCHETYPE_GUILDS } from "./guilds-mapping";

interface DemoDappClientProps {
  rpcUrl: string;
  /** Pinned issuer pubkey (Ed25519 base58). Without it the SDK is unsafe. */
  issuer?: string;
}

type FetchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found"; data: PersonalityAttestation }
  | { kind: "empty" }
  | { kind: "error"; message: string };

const PALETTE = {
  bg: "#0a0a0c",
  surface: "#16161b",
  border: "#27272f",
  text: "#e7e7ea",
  muted: "#9ca3af",
  whisper: "#52525b",
  accent: "#6366f1",
};

const SYSTEM_FONT =
  "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function shorten(addr: string): string {
  return addr.length > 10 ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : addr;
}

export function DemoDappClient({ rpcUrl, issuer }: DemoDappClientProps) {
  const { publicKey, wallet, connect, disconnect, select, wallets } = useWallet();
  const [state, setState] = useState<FetchState>({ kind: "idle" });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Solana wallet adapter does not transition `wallet` synchronously after
  // select() — defer connect to the next render where wallet is populated.
  const pendingConnectRef = useRef(false);
  useEffect(() => {
    if (!pendingConnectRef.current) return;
    if (!wallet) return;
    pendingConnectRef.current = false;
    connect().catch(() => {});
  }, [wallet, connect]);

  const connectAdapter = useCallback(
    (adapterName: WalletName) => {
      if (wallet?.adapter.name === adapterName) {
        connect().catch(() => {});
        return;
      }
      pendingConnectRef.current = true;
      select(adapterName);
    },
    [wallet, connect, select],
  );

  // The actual SDK call — when wallet connects, fetch attestation.
  useEffect(() => {
    if (!publicKey) {
      setState({ kind: "idle" });
      return;
    }
    let cancelled = false;
    setState({ kind: "loading" });
    readPersonalityByOwner(rpcUrl, publicKey.toBase58(), { issuer })
      .then((card) => {
        if (cancelled) return;
        setState(card ? { kind: "found", data: card } : { kind: "empty" });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "rpc error";
        setState({ kind: "error", message });
      });
    return () => {
      cancelled = true;
    };
  }, [publicKey, rpcUrl, issuer]);

  const wrapStyle: React.CSSProperties = {
    minHeight: "calc(100vh - 3.5rem)",
    background: PALETTE.bg,
    color: PALETTE.text,
    fontFamily: SYSTEM_FONT,
    padding: "clamp(32px, 6vh, 64px) clamp(20px, 5vw, 48px)",
    display: "flex",
    flexDirection: "column",
    gap: 32,
    alignItems: "center",
  };

  return (
    <div style={wrapStyle}>
      <Header />

      <main style={{ width: "100%", maxWidth: 720, display: "flex", flexDirection: "column", gap: 32 }}>
        {!mounted ? (
          <Card><p style={{ color: PALETTE.muted, margin: 0 }}>Loading…</p></Card>
        ) : !publicKey ? (
          <ConnectGate
            wallets={wallets}
            onConnect={connectAdapter}
          />
        ) : (
          <ConnectedView
            address={publicKey.toBase58()}
            state={state}
            onDisconnect={() => disconnect().catch(() => {})}
          />
        )}

        <CodeSnippet />
      </main>

      <Footer />
    </div>
  );
}

/* ============================================================
   Sub-components
   ============================================================ */

function Header() {
  return (
    <header style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}>
      <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: PALETTE.whisper }}>
        Third-party demo · not a real product
      </p>
      <h1 style={{ margin: 0, fontSize: "clamp(36px, 5vw, 56px)", fontWeight: 700, letterSpacing: "-0.02em" }}>
        ChessGuild
      </h1>
      <p style={{ margin: 0, fontSize: 16, color: PALETTE.muted, maxWidth: 480 }}>
        On-chain guilds for chess soul-mates. Connect your wallet — we read your archetype directly from Solana.
      </p>
    </header>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <article
      style={{
        background: PALETTE.surface,
        border: `1px solid ${PALETTE.border}`,
        borderRadius: 12,
        padding: "clamp(24px, 4vw, 40px)",
        ...style,
      }}
    >
      {children}
    </article>
  );
}

function ConnectGate({
  wallets,
  onConnect,
}: {
  wallets: ReturnType<typeof useWallet>["wallets"];
  onConnect: (name: WalletName) => void;
}) {
  const primary = wallets?.[0];
  return (
    <Card>
      <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Step 1 · Connect your wallet</h2>
      <p style={{ margin: "12px 0 24px", color: PALETTE.muted, fontSize: 14 }}>
        We'll read your Personality Card on-chain — no API call, no signup. If you've never minted, you'll see an empty state. Mint one at <a href="/" style={{ color: PALETTE.accent }}>blitz-and-chill.com</a> first.
      </p>
      {primary && (
        <button
          onClick={() => onConnect(primary.adapter.name)}
          style={{
            background: PALETTE.accent,
            color: "white",
            border: "none",
            borderRadius: 8,
            padding: "12px 24px",
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: SYSTEM_FONT,
          }}
        >
          Connect {primary.adapter.name}
        </button>
      )}
    </Card>
  );
}

function ConnectedView({
  address,
  state,
  onDisconnect,
}: {
  address: string;
  state: FetchState;
  onDisconnect: () => void;
}) {
  return (
    <>
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase", color: PALETTE.whisper }}>
              Connected wallet
            </p>
            <code style={{ fontSize: 13, color: PALETTE.muted }}>{shorten(address)}</code>
          </div>
          <button
            onClick={onDisconnect}
            style={{
              background: "transparent",
              color: PALETTE.muted,
              border: `1px solid ${PALETTE.border}`,
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 13,
              cursor: "pointer",
              fontFamily: SYSTEM_FONT,
            }}
          >
            Disconnect
          </button>
        </div>
      </Card>

      <Card>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Step 2 · Reading your soul on-chain</h2>
        <div style={{ marginTop: 24 }}>
          <ResultView state={state} />
        </div>
      </Card>

      {state.kind === "found" && <GuildMatch attestation={state.data} />}
    </>
  );
}

function ResultView({ state }: { state: FetchState }) {
  if (state.kind === "loading") {
    return <p style={{ margin: 0, color: PALETTE.muted }}>Querying Metaplex Core via Umi…</p>;
  }
  if (state.kind === "empty") {
    return (
      <p style={{ margin: 0, color: PALETTE.muted, fontSize: 15 }}>
        No Personality Card found for this wallet. Mint one at <a href="/" style={{ color: PALETTE.accent }}>blitz-and-chill.com</a> first, then come back.
      </p>
    );
  }
  if (state.kind === "error") {
    return (
      <p style={{ margin: 0, color: "#fca5a5", fontSize: 14 }}>
        SDK error: <code>{state.message}</code>
      </p>
    );
  }
  if (state.kind === "found") {
    const { data } = state;
    const confidencePct = Math.round(data.confidence * 100);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p style={{ margin: 0, fontSize: 13, color: PALETTE.whisper, letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Archetype
        </p>
        <p style={{ margin: 0, fontSize: 32, fontWeight: 700 }}>{data.archetypeName ?? data.archetype}</p>
        {data.archetypeTagline && (
          <p style={{ margin: "4px 0 0", fontStyle: "italic", color: PALETTE.muted, fontSize: 16 }}>
            {data.archetypeTagline}
          </p>
        )}
        <p style={{ margin: "12px 0 0", color: PALETTE.muted, fontSize: 13 }}>
          Confidence {confidencePct}% · attested by oracle <code>{shorten(data.issuer)}</code>
        </p>
      </div>
    );
  }
  return null;
}

function GuildMatch({ attestation }: { attestation: PersonalityAttestation }) {
  const guild = ARCHETYPE_GUILDS[attestation.archetype];
  if (!guild) {
    return (
      <Card>
        <p style={{ margin: 0, color: PALETTE.muted }}>
          No guild matches this archetype yet. (Demo only knows the canonical 9.)
        </p>
      </Card>
    );
  }
  return (
    <Card style={{ borderLeft: `3px solid ${guild.accent}` }}>
      <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: PALETTE.whisper }}>
        Step 3 · You've been matched
      </p>
      <h2 style={{ margin: "8px 0 0", fontSize: 28, fontWeight: 700 }}>
        Welcome to{" "}
        <span style={{ color: guild.accent }}>{guild.name}</span>
      </h2>
      <p style={{ margin: "12px 0 0", fontStyle: "italic", color: PALETTE.muted, fontSize: 17 }}>
        “{guild.motto}”
      </p>
      <p style={{ margin: "20px 0 0", fontSize: 13, color: PALETTE.whisper }}>
        {guild.members} members · joined via Personality SDK
      </p>
    </Card>
  );
}

function CodeSnippet() {
  return (
    <details style={{ marginTop: 8 }}>
      <summary
        style={{
          cursor: "pointer",
          fontSize: 13,
          color: PALETTE.muted,
          letterSpacing: "0.05em",
        }}
      >
        How does this work? (3 lines of SDK)
      </summary>
      <pre
        style={{
          marginTop: 12,
          background: PALETTE.surface,
          border: `1px solid ${PALETTE.border}`,
          borderRadius: 8,
          padding: 20,
          fontSize: 13,
          lineHeight: 1.6,
          overflow: "auto",
          color: PALETTE.text,
          fontFamily:
            "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        }}
      >
{`import { readPersonalityByOwner } from "@blitzchill/personality-sdk";

const card = await readPersonalityByOwner(rpcUrl, walletAddress, { issuer: ORACLE });
if (card?.archetype === "intuitif") joinGuild(card);`}
      </pre>
      <p style={{ marginTop: 8, fontSize: 12, color: PALETTE.whisper }}>
        Pure on-chain read via Metaplex Core + Umi. Zero B&C API call. If B&C disappears tomorrow, this still works.
      </p>
    </details>
  );
}

function Footer() {
  return (
    <footer
      style={{
        marginTop: "auto",
        paddingTop: 32,
        textAlign: "center",
        color: PALETTE.whisper,
        fontSize: 12,
      }}
    >
      <p style={{ margin: 0 }}>
        Powered by{" "}
        <a
          href="/"
          style={{ color: PALETTE.accent, textDecoration: "none" }}
        >
          Blitz &amp; Chill Identity SDK
        </a>{" "}
        · MIT licensed
      </p>
      <p style={{ margin: "6px 0 0" }}>
        Fictional demo. ChessGuild is not a real product.
      </p>
    </footer>
  );
}
