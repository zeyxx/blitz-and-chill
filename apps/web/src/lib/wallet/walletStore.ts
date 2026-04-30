import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WalletState } from './types';

const WALLET_STORAGE_KEY = 'wallet:cache:mainnet-beta';

interface WalletStore extends WalletState {
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  setAddress: (address: string | null) => void;
  clearWallet: () => void;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    (set) => ({
      address: null,
      isConnected: false,
      isLoading: false,
      error: null,

      setError: (error) => set({ error, isLoading: false }),

      setLoading: (loading) => set({ isLoading: loading }),

      setAddress: (address) => set({
        address,
        isConnected: !!address,
      }),

      clearWallet: () => set({
        address: null,
        isConnected: false,
        error: null,
      }),
    }),
    {
      name: WALLET_STORAGE_KEY,
    }
  )
);
