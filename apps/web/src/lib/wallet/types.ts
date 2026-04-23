import type { PersonalityResult } from '@blitzchill/shared';

export type BadgeResponse = {
  address: string;
  hasBalance?: boolean;
  badge?: PersonalityResult;
  error?: string;
};

export type WalletState = {
  address: string | null;
  isConnected: boolean;
  badge: PersonalityResult | null;
  badgeFetchedAt: number | null;
  isLoading: boolean;
  error: string | null;
};
