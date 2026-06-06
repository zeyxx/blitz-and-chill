'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { PrivySync } from './PrivySync';
import { isPrivyEnabled, privyAppId } from '@/lib/auth-availability';
import { AuthRuntimeProvider } from '@/lib/auth-runtime';

export function AuthProviders({ children }: { children: React.ReactNode }) {
  if (!isPrivyEnabled) {
    return <AuthRuntimeProvider>{children}</AuthRuntimeProvider>;
  }

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        appearance: {
          theme: 'dark',
          accentColor: '#d4a017',
          showWalletLoginFirst: true,
          logo: '/icon.svg',
        },
        loginMethods: ['google', 'discord', 'wallet'],
        // solanaClusters is a newer/specific property, casting to any if types are strict
      } as any}
    >
      <PrivySync />
      <AuthRuntimeProvider>{children}</AuthRuntimeProvider>
    </PrivyProvider>
  );
}
