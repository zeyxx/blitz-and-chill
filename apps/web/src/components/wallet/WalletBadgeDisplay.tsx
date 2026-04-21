'use client';

import type { Badge } from '../../lib/wallet/types';

interface WalletBadgeDisplayProps {
  badge: Badge | null;
  isFetching: boolean;
  isFresh: boolean;
  timeAgo: string | null;
  error: string | null;
  onRefresh: () => void;
}

export const WalletBadgeDisplay = ({
  badge, isFetching, isFresh, timeAgo, error, onRefresh,
}: WalletBadgeDisplayProps) => {
  if (error) {
    return (
      <div className="p-4 bg-danger-muted border border-danger rounded">
        <p className="text-danger text-sm font-medium">Error</p>
        <p className="text-danger/80 text-sm mt-1">{error}</p>
        <button
          onClick={onRefresh}
          disabled={isFetching}
          className="mt-2 px-3 py-1 bg-danger text-white text-xs rounded hover:opacity-90 disabled:opacity-50"
        >
          {isFetching ? 'Retrying...' : 'Retry'}
        </button>
      </div>
    );
  }

  if (!badge) {
    return (
      <div className="p-4 bg-card border border-card-border rounded">
        <p className="text-muted text-sm">
          Play a game first to see your Chess Personality badge.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-card border border-card-border rounded">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-accent">{badge.archetype}</h3>
          <p className="text-xs text-foreground/70 mt-1">
            Confidence: {(badge.confidence * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-foreground/60 mt-1">{badge.gamesAnalyzed} games analyzed</p>
          {timeAgo && !isFresh && <p className="text-xs text-foreground/50 mt-2">⏱️ {timeAgo}</p>}
        </div>
        <button
          onClick={onRefresh}
          disabled={isFetching || isFresh}
          className="px-3 py-1 bg-accent text-accent-foreground text-xs rounded hover:opacity-90 disabled:opacity-50"
        >
          {isFetching ? 'Loading...' : 'Refresh'}
        </button>
      </div>
    </div>
  );
};
