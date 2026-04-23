'use client';

import { useTranslations } from 'next-intl';
import type { PersonalityResult } from '@blitzchill/shared';

interface WalletBadgeDisplayProps {
  badge: PersonalityResult | null;
  isFetching: boolean;
  isFresh: boolean;
  timeAgo: string | null;
  error: string | null;
  onRefresh: () => void;
}

export const WalletBadgeDisplay = ({
  badge, isFetching, isFresh, timeAgo, error, onRefresh,
}: WalletBadgeDisplayProps) => {
  const t = useTranslations('wallet');

  if (error) {
    return (
      <div className="p-4 bg-danger-muted border border-danger rounded">
        <p className="text-danger text-sm font-medium">{t('error')}</p>
        <p className="text-danger/80 text-sm mt-1">{error}</p>
        <button
          onClick={onRefresh}
          disabled={isFetching}
          className="mt-2 px-3 py-1 bg-danger text-white text-xs rounded hover:opacity-90 disabled:opacity-50"
        >
          {isFetching ? t('retrying') : t('retry')}
        </button>
      </div>
    );
  }

  if (!badge) {
    return (
      <div className="p-4 bg-card border border-card-border rounded">
        <p className="text-muted text-sm">
          {t('noBadge')}
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-card border border-card-border rounded">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h3 className="font-bold text-accent">{badge.archetype.name}</h3>
          <p className="text-xs text-foreground/70 mt-1">
            {t('confidence', { confidence: Math.round(badge.confidence * 100) })}
          </p>
          <p className="text-xs text-foreground/60 mt-1">
            {t('gamesAnalyzed', { count: badge.signals.gamesAnalyzed })}
          </p>
          {timeAgo && !isFresh && (
            <p className="text-xs text-foreground/50 mt-2">
              {t('staleData', { timeAgo })}
            </p>
          )}
        </div>
        <div className="flex gap-2 ml-4">
          <button
            onClick={onRefresh}
            disabled={isFetching || isFresh}
            className="px-3 py-1 bg-accent text-accent-foreground text-xs rounded hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            {isFetching ? t('refreshing') : t('refresh')}
          </button>
        </div>
      </div>
    </div>
  );
};
