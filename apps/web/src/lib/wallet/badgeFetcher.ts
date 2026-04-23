// apps/web/src/lib/wallet/badgeFetcher.ts

import type { BadgeResponse } from './types';
import type { PersonalityResult } from '@blitzchill/shared';

const CACHE_TTL = 3600000; // 1 hour
const BADGE_CACHE_KEY = 'wallet:cache:mainnet-beta';

export const badgeFetcher = {
  /**
   * Fetch badge from API, handling errors gracefully.
   * Returns Badge or null if not found/error.
   */
  async fetch(address: string): Promise<PersonalityResult | null> {
    try {
      const response = await fetch(
        `/api/personality/badge?address=${encodeURIComponent(address)}`
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: BadgeResponse = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      return data.badge || null;
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      throw new Error(`Failed to fetch badge: ${message}`);
    }
  },

  /**
   * Get cached badge if fresh, otherwise null.
   */
  getCached(): { address: string; badge: PersonalityResult | null; fetchedAt: number } | null {
    const cached = localStorage.getItem(BADGE_CACHE_KEY);
    if (!cached) return null;

    const data = JSON.parse(cached);
    const now = Date.now();

    if (data.expiresAt && now > data.expiresAt) {
      // Expired, remove from cache
      localStorage.removeItem(BADGE_CACHE_KEY);
      return null;
    }

    return {
      address: data.address,
      badge: data.badge,
      fetchedAt: data.fetchedAt,
    };
  },

  /**
   * Clear cache.
   */
  clearCache(): void {
    localStorage.removeItem(BADGE_CACHE_KEY);
  },
};
