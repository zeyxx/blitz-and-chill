'use client';

import { useTranslations } from 'next-intl';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletStore } from '../../lib/wallet/walletStore';
import { useSolanaWallet } from './hooks';
import { WalletButton } from './WalletButton';

export const WalletSection = () => {
  const t = useTranslations('wallet');
  const { publicKey } = useWallet();
  const { address } = useWalletStore();

  useSolanaWallet();

  return (
    <div className="space-y-4">
      <WalletButton />
      {publicKey && (
        <div className="p-4 bg-card rounded border border-card-border text-sm">
          <p className="text-foreground">
            {t('connected')}{' '}
            <code className="bg-muted px-2 py-1 rounded">
              {address?.substring(0, 8)}...{address?.substring(address!.length - 8)}
            </code>
          </p>
        </div>
      )}
    </div>
  );
};
