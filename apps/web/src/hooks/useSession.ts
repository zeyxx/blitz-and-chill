'use client';

import { useAuthRuntime } from '@/lib/auth-runtime';

/**
 * Bridge hook to maintain compatibility with existing code during Privy migration.
 * Replaces the old Better-Auth based useSession.
 */
export function useSession() {
  const { data, isPending, status } = useAuthRuntime();
  return { data, isPending, status };
}
