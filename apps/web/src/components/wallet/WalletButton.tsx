'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useWallet } from '@solana/wallet-adapter-react';
import type { WalletName } from '@solana/wallet-adapter-base';
import { useSolanaWallet } from './hooks';

export const WalletButton = () => {
  const t = useTranslations('wallet');
  const { publicKey, wallet, connect, disconnect, select, wallets } = useWallet();
  useSolanaWallet();

  // Mount gate: Solana wallet adapter's `wallets` array is empty during SSR and
  // populated only after client mount. Rendering the button list before mount
  // causes a hydration mismatch (same pattern as useWalletBadge fix in 8f0743d).
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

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
      /* user rejection / extension absent */
    });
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

  if (!mounted) {
    return <div className="flex gap-2 justify-center" aria-hidden="true" />;
  }

  if (!publicKey) {
    const primary = wallets?.[0];
    const secondary = wallets?.[1];
    return (
      <div className="flex gap-2 justify-center">
        {primary && (
          <button
            onClick={() => connectAdapter(primary.adapter.name)}
            className="px-4 py-2 bg-accent text-accent-foreground rounded hover:opacity-90 transition"
          >
            {t('connectPhantom')}
          </button>
        )}
        {secondary && (
          <button
            onClick={() => connectAdapter(secondary.adapter.name)}
            className="px-4 py-2 bg-muted text-foreground rounded hover:opacity-80 transition text-sm"
          >
            {t('moreWallets')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex gap-2 justify-center">
      <button
        onClick={() => disconnect()}
        className="px-4 py-2 bg-danger text-white rounded hover:opacity-90 transition"
      >
        {t('disconnect')}
      </button>
    </div>
  );
};
