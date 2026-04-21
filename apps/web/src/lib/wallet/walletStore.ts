import { create } from 'zustand';
import type { Badge, WalletState, BadgeResponse } from './types';

const BADGE_CACHE_KEY = 'wallet:cache:mainnet-beta';
const CACHE_TTL = 3600000; // 1 hour

interface WalletStore extends WalletState {
  setBadge: (badge: Badge | null, now: number) => void;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  setAddress: (address: string | null) => void;
  clearWallet: () => void;
  refetchBadge: (address: string) => Promise<void>;
}

export const useWalletStore = create<WalletStore>((set) => {
  // Hydrate from localStorage on init
  const cached = localStorage.getItem(BADGE_CACHE_KEY);
  const initialState = cached ? JSON.parse(cached) : {};

  return {
    address: initialState.address || null,
    isConnected: !!initialState.address,
    badge: initialState.badge || null,
    badgeFetchedAt: initialState.fetchedAt || null,
    isLoading: false,
    error: null,

    setBadge: (badge, now) => set((state) => {
      const newState = {
        badge,
        badgeFetchedAt: now,
        error: null,
        isLoading: false,
      };
      if (state.address) {
        localStorage.setItem(BADGE_CACHE_KEY, JSON.stringify({
          address: state.address,
          badge,
          fetchedAt: now,
          expiresAt: now + CACHE_TTL,
        }));
      }
      return newState;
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
          set((state) => {
            const newState = {
              badge: data.badge || null,
              badgeFetchedAt: Date.now(),
              error: null,
              isLoading: false,
            };
            if (state.address) {
              localStorage.setItem(BADGE_CACHE_KEY, JSON.stringify({
                address: state.address,
                badge: data.badge || null,
                fetchedAt: Date.now(),
                expiresAt: Date.now() + CACHE_TTL,
              }));
            }
            return newState;
          });
        }
      } catch (e) {
        set({
          error: 'Network error. Check your connection.',
          isLoading: false,
        });
      }
    },
  };
});
