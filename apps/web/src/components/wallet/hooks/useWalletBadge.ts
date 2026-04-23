'use client';

import { useState, useCallback, useEffect } from 'react';
import { useWalletStore } from '../../../lib/wallet/walletStore';

const CACHE_TTL = 3600000;

function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export const useWalletBadge = (address: string | null) => {
  const { badge, badgeFetchedAt, isLoading, error, refetchBadge } = useWalletStore();
  const [isFresh, setIsFresh] = useState(false);
  const [timeAgo, setTimeAgo] = useState<string | null>(null);

  useEffect(() => {
    if (!badgeFetchedAt) {
      setIsFresh(false);
      setTimeAgo(null);
      return;
    }
    setIsFresh(Date.now() - badgeFetchedAt < CACHE_TTL);
    setTimeAgo(formatTimeAgo(badgeFetchedAt));
  }, [badgeFetchedAt]);

  const handleRefresh = useCallback(() => {
    if (!address) return;
    refetchBadge(address);
  }, [address, refetchBadge]);

  return { badge, isLoading, error, isFresh, timeAgo, handleRefresh };
};
