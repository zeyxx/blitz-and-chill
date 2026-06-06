'use client';

import { usePrivy } from '@privy-io/react-auth';
import { useEffect } from 'react';

/**
 * Component that syncs the Privy user session with our PostgreSQL database.
 * Included in AuthProviders to ensure it runs globally.
 */
export function PrivySync() {
  const { user, authenticated, ready } = usePrivy();

  useEffect(() => {
    if (ready && authenticated && user) {
      // Small delay to ensure no race conditions with first login
      const timer = setTimeout(() => {
        fetch('/api/auth/privy-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id }),
        }).catch((err) => console.error('Privy sync failed', err));
      }, 1000);
      return () => clearTimeout(timer);
    }
    // Explicit return for TS
    return undefined;
  }, [ready, authenticated, user]);

  return null;
}
