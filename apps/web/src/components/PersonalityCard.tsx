'use client';

import { useTranslations } from 'next-intl';
import type { PersonalityResult } from '@blitzchill/shared';
import { WalletBadgeDisplay, useWalletBadge } from './wallet';
import { useWalletStore } from '@/lib/wallet/walletStore';
import { useLocalPersonality } from '@/hooks/useLocalPersonality';

interface PersonalityCardProps {
  /** Pre-computed result (e.g. from server auth flow). Ignored when `source="local"`. */
  result?: PersonalityResult;
  /**
   * "local" → read the result from useLocalPersonality (solo stateless path)
   * "prop"  → use props.result directly (server-computed path)
   * default: "prop" for backward compatibility with existing usage.
   */
  source?: 'local' | 'prop';
}

export const PersonalityCard = ({ result, source = 'prop' }: PersonalityCardProps) => {
  const t = useTranslations();
  const { address } = useWalletStore();
  const { badge, isLoading, error, isFresh, timeAgo, handleRefresh } = useWalletBadge(address);
  const local = useLocalPersonality();

  const effective: PersonalityResult | null = source === 'local' ? local : (result ?? null);

  if (!effective) {
    return (
      <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm text-sm text-gray-500">
        {t('personality.noGamesYet')}
      </div>
    );
  }

  const { archetype, stats } = effective;

  return (
    <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* Personality Info */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{archetype.name}</h2>
        <p className="text-sm text-gray-600 mt-1 italic">{archetype.tagline}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">
              {s.label}
            </p>
            <p className="text-lg font-bold text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Wallet Badge Section */}
      {address && (
        <div className="mt-4 pt-4 border-t">
          <p className="text-xs text-gray-500 mb-2">{t('wallet.solnaBadge')}</p>
          <WalletBadgeDisplay
            badge={badge}
            isFetching={isLoading}
            isFresh={isFresh}
            timeAgo={timeAgo}
            error={error}
            onRefresh={handleRefresh}
          />
        </div>
      )}
    </div>
  );
};
