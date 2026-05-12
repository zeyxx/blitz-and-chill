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
import { useTranslations } from "next-intl";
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

/**
 * Pre-baked wallet addresses with a known Personality Card on devnet.
 * Lets judges and curious visitors run the full demo flow without
 * installing Phantom or minting a card themselves.
 */
const EXAMPLE_WALLETS: ReadonlyArray<{ address: string; label: string }> = [
  {
    address: "9Fn6WdFfvDYAbDBjavkm57QCvtJcGWS5yYPMMM51ETqA",
    label: "Founder · L'Intuitif",
  },
];

function shorten(addr: string): string {
  return addr.length > 10 ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : addr;
}

export function DemoDappClient({ rpcUrl, issuer }: DemoDappClientProps) {
  const { publicKey, wallet, connect, disconnect, select, wallets } = useWallet();
  const [state, setState] = useState<FetchState>({ kind: "idle" });
  const [mounted, setMounted] = useState(false);
  const [exampleAddress, setExampleAddress] = useState<string | null>(null);

  // Resolve the address we're querying: real wallet wins, fallback to example.
  const activeAddress = publicKey?.toBase58() ?? exampleAddress;
  const isExample = !publicKey && exampleAddress !== null;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Picking an example wallet should never fight a real connected wallet.
  useEffect(() => {
    if (publicKey && exampleAddress) setExampleAddress(null);
  }, [publicKey, exampleAddress]);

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

  // The actual SDK call — fires for real wallet OR picked example address.
  useEffect(() => {
    if (!activeAddress) {
      setState({ kind: "idle" });
      return;
    }
    let cancelled = false;
    setState({ kind: "loading" });
    readPersonalityByOwner(rpcUrl, activeAddress, { issuer })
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
  }, [activeAddress, rpcUrl, issuer]);

  const wrapStyle: React.CSSProperties = {
    position: "fixed",
    top: "3.5rem",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
    background: PALETTE.bg,
    color: PALETTE.text,
    fontFamily: SYSTEM_FONT,
    padding: "clamp(16px, 3vh, 32px) clamp(20px, 5vw, 48px)",
    display: "flex",
    flexDirection: "column",
    gap: "clamp(16px, 2.5vh, 28px)",
    alignItems: "center",
  };

  return (
    <div style={wrapStyle}>
      <Header />

      <main
        style={{
          width: "100%",
          maxWidth: 1040,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          minHeight: 0,
        }}
      >
        {!mounted ? (
          <Card><p style={{ color: PALETTE.muted, margin: 0 }}>Loading…</p></Card>
        ) : !activeAddress ? (
          <ConnectGate
            wallets={wallets}
            onConnect={connectAdapter}
            onPickExample={(addr) => setExampleAddress(addr)}
          />
        ) : (
          <ConnectedView
            address={activeAddress}
            isExample={isExample}
            state={state}
            onClear={() => {
              if (isExample) setExampleAddress(null);
              else disconnect().catch(() => {});
            }}
          />
        )}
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
    <header style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textAlign: "center" }}>
      <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: PALETTE.whisper }}>
        Third-party demo · not a real product
      </p>
      <h1 style={{ margin: 0, fontSize: "clamp(28px, 3.5vw, 40px)", fontWeight: 700, letterSpacing: "-0.02em" }}>
        ChessGuild
      </h1>
      <p style={{ margin: 0, fontSize: 14, color: PALETTE.muted, maxWidth: 520 }}>
        On-chain guilds — connect your wallet, we read your archetype directly from Solana.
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
        padding: "clamp(20px, 3vw, 32px)",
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
  onPickExample,
}: {
  wallets: ReturnType<typeof useWallet>["wallets"];
  onConnect: (name: WalletName) => void;
  onPickExample: (address: string) => void;
}) {
  const primary = wallets?.[0];
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "clamp(16px, 2vw, 24px)",
        alignItems: "stretch",
      }}
    >
      <Card>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Connect your wallet</h2>
        <p style={{ margin: "10px 0 16px", color: PALETTE.muted, fontSize: 13, lineHeight: 1.5 }}>
          We read your Personality Card directly on-chain — zero B&C API call. No card yet? Mint one at{" "}
          <a href="/" style={{ color: PALETTE.accent }}>blitz-and-chill.com</a>.
        </p>
        {primary && (
          <button
            onClick={() => onConnect(primary.adapter.name)}
            style={{
              background: PALETTE.accent,
              color: "white",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: SYSTEM_FONT,
            }}
          >
            Connect {primary.adapter.name}
          </button>
        )}
        {EXAMPLE_WALLETS.length > 0 && (
          <div
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: `1px solid ${PALETTE.border}`,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 10,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: PALETTE.whisper,
              }}
            >
              No wallet? Try an example
            </p>
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
              {EXAMPLE_WALLETS.map((ex) => (
                <button
                  key={ex.address}
                  onClick={() => onPickExample(ex.address)}
                  style={{
                    background: "transparent",
                    color: PALETTE.text,
                    border: `1px solid ${PALETTE.border}`,
                    borderRadius: 6,
                    padding: "8px 12px",
                    fontSize: 12,
                    cursor: "pointer",
                    fontFamily: SYSTEM_FONT,
                    textAlign: "left",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <span style={{ color: PALETTE.muted }}>{ex.label}</span>
                  <code style={{ color: PALETTE.whisper, fontSize: 11 }}>{shorten(ex.address)}</code>
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>
      <SnippetCard />
    </div>
  );
}

function ConnectedView({
  address,
  isExample,
  state,
  onClear,
}: {
  address: string;
  isExample: boolean;
  state: FetchState;
  onClear: () => void;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: state.kind === "found" ? "1fr 1fr" : "1fr",
        gap: "clamp(16px, 2vw, 24px)",
        alignItems: "stretch",
      }}
    >
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: isExample ? PALETTE.accent : PALETTE.whisper }}>
              {isExample ? "Example wallet" : "Connected"}
            </p>
            <code style={{ fontSize: 12, color: PALETTE.muted }}>{shorten(address)}</code>
          </div>
          <button
            onClick={onClear}
            style={{
              background: "transparent",
              color: PALETTE.muted,
              border: `1px solid ${PALETTE.border}`,
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: SYSTEM_FONT,
            }}
          >
            {isExample ? "Clear" : "Disconnect"}
          </button>
        </div>
        <ResultView state={state} />
      </Card>

      {state.kind === "found" ? (
        <GuildMatch attestation={state.data} />
      ) : (
        <SnippetCard />
      )}
    </div>
  );
}

function ResultView({ state }: { state: FetchState }) {
  if (state.kind === "loading") {
    return <p style={{ margin: 0, color: PALETTE.muted, fontSize: 14 }}>Querying Metaplex Core via Umi…</p>;
  }
  if (state.kind === "empty") {
    return (
      <p style={{ margin: 0, color: PALETTE.muted, fontSize: 14 }}>
        No Personality Card found for this wallet. Mint one at{" "}
        <a href="/" style={{ color: PALETTE.accent }}>blitz-and-chill.com</a> first.
      </p>
    );
  }
  if (state.kind === "error") {
    return (
      <p style={{ margin: 0, color: "#fca5a5", fontSize: 13 }}>
        SDK error: <code>{state.message}</code>
      </p>
    );
  }
  if (state.kind === "found") {
    const { data } = state;
    const confidencePct = Math.round(data.confidence * 100);
    return <ResultViewFound data={data} confidencePct={confidencePct} />;
  }
  return null;
}

function GuildMatch({ attestation }: { attestation: PersonalityAttestation }) {
  const guild = ARCHETYPE_GUILDS[attestation.archetype];
  if (!guild) {
    return (
      <Card>
        <p style={{ margin: 0, color: PALETTE.muted, fontSize: 13 }}>
          No guild matches this archetype yet.
        </p>
      </Card>
    );
  }
  return (
    <Card style={{ borderLeft: `3px solid ${guild.accent}` }}>
      <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: PALETTE.whisper }}>
        Matched guild
      </p>
      <h2 style={{ margin: "6px 0 0", fontSize: "clamp(20px, 2.4vw, 26px)", fontWeight: 700, lineHeight: 1.2 }}>
        <span style={{ color: guild.accent }}>{guild.name}</span>
      </h2>
      <p style={{ margin: "10px 0 0", fontStyle: "italic", color: PALETTE.muted, fontSize: 14, lineHeight: 1.4 }}>
        “{guild.motto}”
      </p>
      <p style={{ margin: "12px 0 0", fontSize: 11, color: PALETTE.whisper }}>
        {guild.members} members · via Personality SDK
      </p>
    </Card>
  );
}

function SnippetCard() {
  return (
    <Card>
      <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: PALETTE.whisper }}>
        How it works · 3 lines
      </p>
      <pre
        style={{
          margin: "12px 0 0",
          background: PALETTE.bg,
          border: `1px solid ${PALETTE.border}`,
          borderRadius: 6,
          padding: "12px 14px",
          fontSize: 11,
          lineHeight: 1.55,
          overflow: "hidden",
          color: PALETTE.text,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        }}
      >
{`import { readPersonalityByOwner }
  from "@blitzchill/personality-sdk";

const card = await readPersonalityByOwner(
  rpc, wallet, { issuer: ORACLE });
if (card?.archetype === "intuitif")
  joinGuild(card);`}
      </pre>
      <p style={{ margin: "10px 0 0", fontSize: 11, color: PALETTE.whisper, lineHeight: 1.4 }}>
        Pure Metaplex Core + Umi read. Zero B&C API. If B&C disappears, this still works.
      </p>
    </Card>
  );
}

function ResultViewFound({
  data,
  confidencePct,
}: {
  data: PersonalityAttestation;
  confidencePct: number;
}) {
  const tArchetype = useTranslations("archetype");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <p style={{ margin: 0, fontSize: 11, color: PALETTE.whisper, letterSpacing: "0.12em", textTransform: "uppercase" }}>
        Archetype
      </p>
      <p style={{ margin: 0, fontSize: "clamp(22px, 2.6vw, 28px)", fontWeight: 700, lineHeight: 1.15 }}>
        {data.archetypeName ?? data.archetype}
      </p>
      <p style={{ margin: "2px 0 0", fontStyle: "italic", color: PALETTE.muted, fontSize: 14, lineHeight: 1.4 }}>
        {tArchetype(`${data.archetype}.tagline`)}
      </p>
      <p style={{ margin: "8px 0 0", color: PALETTE.muted, fontSize: 12 }}>
        {confidencePct}% confidence · oracle <code>{shorten(data.issuer)}</code>
      </p>
    </div>
  );
}

function Footer() {
  return (
    <footer
      style={{
        textAlign: "center",
        color: PALETTE.whisper,
        fontSize: 11,
      }}
    >
      Powered by{" "}
      <a href="/" style={{ color: PALETTE.accent, textDecoration: "none" }}>
        Blitz &amp; Chill Identity SDK
      </a>{" "}
      · MIT · Fictional demo, not a real product
    </footer>
  );
}
