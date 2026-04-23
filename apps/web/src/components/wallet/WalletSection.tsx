'use client';

import { useTranslations } from 'next-intl';
import { useWallet } from '@solana/wallet-adapter-react';
import { Link } from '@/i18n/navigation';
import { useWalletStore } from '../../lib/wallet/walletStore';
import { useSolanaWallet, useWalletBadge } from './hooks';
import { WalletButton } from './WalletButton';
import { WalletBadgeDisplay } from './WalletBadgeDisplay';

export const WalletSection = () => {
  const t = useTranslations('wallet');
  const { publicKey } = useWallet();
  const { address, badge, isLoading, error } = useWalletStore();
  const { isFresh, timeAgo, handleRefresh } = useWalletBadge(address);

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
      {publicKey && (
        <div className="space-y-3">
          <WalletBadgeDisplay
            badge={badge}
            isFetching={isLoading}
            isFresh={isFresh}
            timeAgo={timeAgo}
            error={error}
            onRefresh={handleRefresh}
          />
          {badge && (
            <Link
              href={`/personality/${publicKey.toString()}`}
              className="text-xs text-accent hover:underline inline-block"
            >
              {t('solnaBadge')} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
};
