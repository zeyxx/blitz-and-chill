"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { MintPermit } from "./permit-signer";

const STORAGE_KEY = "mint-permit:cache:v1";

export interface StoredPermit {
  permit: MintPermit;
  signatureBase58: string;
  uri: string;
  receivedAt: number;
}

interface PermitStoreState {
  /** Indexed by wallet address — one stored permit per wallet. */
  byWallet: Record<string, StoredPermit>;
  recordPermit: (entry: StoredPermit) => void;
  getPermit: (wallet: string) => StoredPermit | null;
  clearWallet: (wallet: string) => void;
  clearAll: () => void;
}

export const useMintPermitStore = create<PermitStoreState>()(
  persist(
    (set, get) => ({
      byWallet: {},
      recordPermit: (entry) =>
        set((state) => ({
          byWallet: { ...state.byWallet, [entry.permit.wallet]: entry },
        })),
      getPermit: (wallet) => get().byWallet[wallet] ?? null,
      clearWallet: (wallet) =>
        set((state) => {
          const next = { ...state.byWallet };
          delete next[wallet];
          return { byWallet: next };
        }),
      clearAll: () => set({ byWallet: {} }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ byWallet: state.byWallet }),
    },
  ),
);

export function mintCountForWallet(state: PermitStoreState, wallet: string): number {
  // V1: single-permit-per-wallet. If we ever record history this becomes
  // state.history[wallet]?.length ?? 0. Today: 1 if present, 0 otherwise.
  return state.byWallet[wallet] ? 1 : 0;
}
