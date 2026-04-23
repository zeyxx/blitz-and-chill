import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WalletState, BadgeResponse } from './types';
import type { PersonalityResult } from '@blitzchill/shared';

const BADGE_CACHE_KEY = 'wallet:cache:mainnet-beta';
const CACHE_TTL = 3600000; // 1 hour

interface WalletStore extends WalletState {
  setBadge: (badge: PersonalityResult | null, now: number) => void;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  setAddress: (address: string | null) => void;
  clearWallet: () => void;
  refetchBadge: (address: string) => Promise<void>;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    (set) => ({
      address: null,
      isConnected: false,
      badge: null,
      badgeFetchedAt: null,
      isLoading: false,
      error: null,

      setBadge: (badge, now) => set({
        badge,
        badgeFetchedAt: now,
        error: null,
        isLoading: false,
      }),

      setError: (error) => set({
        error,
        isLoading: false,
      }),

      setLoading: (loading) => set({ isLoading: loading }),

      setAddress: (address) => set({
        address,
        isConnected: !!address,
      }),

      clearWallet: () => set({
        address: null,
        isConnected: false,
        badge: null,
        badgeFetchedAt: null,
        error: null,
      }),

      refetchBadge: async (address) => {
        set({ isLoading: true });
        try {
          const response = await fetch(
            `/api/personality/badge?address=${encodeURIComponent(address)}`
          );

          if (!response.ok) {
            if (response.status === 429) {
              set({ error: 'Rate limited. Try again in 1 minute.', isLoading: false });
            } else if (response.status === 400) {
              set({ error: 'Invalid wallet address.', isLoading: false });
            } else if (response.status === 404) {
              set({
                badge: null,
                badgeFetchedAt: Date.now(),
                error: null,
                isLoading: false,
              });
            } else {
              set({ error: 'Couldn\'t fetch badge. Try again.', isLoading: false });
            }
            return;
          }

          const data: BadgeResponse = await response.json();

          if (data.error) {
            set({ error: data.error, isLoading: false });
          } else {
            set({
              badge: data.badge || null,
              badgeFetchedAt: Date.now(),
              error: null,
              isLoading: false,
            });
          }
        } catch (e) {
          set({
            error: 'Network error. Check your connection.',
            isLoading: false,
          });
        }
      },
    }),
    {
      name: BADGE_CACHE_KEY,
    }
  )
);
