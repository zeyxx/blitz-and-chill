'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useWallet } from '@solana/wallet-adapter-react';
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

  if (!mounted) {
    return <div className="flex gap-2 justify-center" aria-hidden="true" />;
  }

  if (!publicKey) {
    return (
      <div className="flex gap-2 justify-center">
        {wallets && wallets.length > 0 && (
          <>
            <button
              onClick={() => {
                if (wallets.length > 0 && wallets[0]) {
                  select(wallets[0].adapter.name);
                  connect().catch(() => {});
                }
              }}
              className="px-4 py-2 bg-accent text-accent-foreground rounded hover:opacity-90 transition"
            >
              {wallets.length > 0 && wallets[0]
                ? t('connectPhantom')
                : 'Connect Wallet'}
            </button>
            {wallets.length > 1 && wallets[1] && (
              <button
                onClick={() => {
                  if (wallets.length > 1 && wallets[1]) {
                    select(wallets[1].adapter.name);
                    connect().catch(() => {});
                  }
                }}
                className="px-4 py-2 bg-muted text-foreground rounded hover:opacity-80 transition text-sm"
              >
                {t('moreWallets')}
              </button>
            )}
          </>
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
