'use client';

import { useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletStore } from '../../../lib/wallet/walletStore';

export const useSolanaWallet = () => {
  const { publicKey, wallet, connect, disconnect } = useWallet();
  const { setAddress } = useWalletStore();

  const address = publicKey?.toString() || null;

  useEffect(() => {
    setAddress(address);
  }, [address, setAddress]);

  return { address, wallet, connect, disconnect };
};
