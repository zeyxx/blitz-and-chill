'use client';

import { useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletStore } from '../../../lib/wallet/walletStore';

export const useSolanaWallet = () => {
  const { publicKey, wallet, connect, disconnect } = useWallet();
  const { setAddress, setError, refetchBadge } = useWalletStore();

  const address = publicKey?.toString() || null;

  useEffect(() => {
    if (address) {
      setAddress(address);
      refetchBadge(address).catch((e) => {
        setError(e instanceof Error ? e.message : 'Unknown error');
      });
    }
  }, [address, setAddress, setError, refetchBadge]);

  useEffect(() => {
    if (!address) {
      setAddress(null);
    }
  }, [address, setAddress]);

  return { address, wallet, connect, disconnect };
};
