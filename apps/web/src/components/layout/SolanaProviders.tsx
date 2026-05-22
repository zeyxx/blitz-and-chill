'use client';

import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { clusterApiUrl } from '@solana/web3.js';
import {
  ConnectionProvider,
  WalletProvider,
} from '@solana/wallet-adapter-react';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare';
import { SolongWalletAdapter } from '@solana/wallet-adapter-solong';
import { useMemo } from 'react';

/**
 * Network selection is env-driven so the same artifact can target devnet
 * (hackathon default) or mainnet-beta (post-J11 bascule) without rebuilding.
 *   NEXT_PUBLIC_SOLANA_NETWORK=devnet|mainnet-beta
 *   NEXT_PUBLIC_SOLANA_RPC=<custom RPC URL>   # optional override (e.g. Helius)
 *
 * Default: devnet — Phantom must be set to devnet too for the user to see
 * the asset post-mint. Mainnet readiness is a J11 morning task.
 */
function resolveNetwork(): WalletAdapterNetwork {
  const raw = (
    process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? 'devnet'
  ).toLowerCase();
  if (raw === 'mainnet-beta' || raw === 'mainnet') {
    return WalletAdapterNetwork.Mainnet;
  }
  if (raw === 'testnet') {
    return WalletAdapterNetwork.Testnet;
  }
  return WalletAdapterNetwork.Devnet;
}

function resolveEndpoint(network: WalletAdapterNetwork): string {
  const override = process.env.NEXT_PUBLIC_SOLANA_RPC;
  if (override && override.startsWith('http')) return override;
  return clusterApiUrl(network);
}

export function SolanaProviders({ children }: { children: React.ReactNode }) {
  const network = useMemo(() => resolveNetwork(), []);
  const endpoint = useMemo(() => resolveEndpoint(network), [network]);

  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      new SolongWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={false}>
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}
