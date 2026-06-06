import { PrivyClient } from '@privy-io/node';
import { headers } from 'next/headers';

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || 'missing';
const PRIVY_APP_SECRET = process.env.PRIVY_APP_SECRET || 'missing';

// Lazy instantiation to avoid build-time errors when ENV vars are missing
let privy: any = null;
function getPrivy() {
  if (!privy) {
    privy = new (PrivyClient as any)(PRIVY_APP_ID, PRIVY_APP_SECRET);
  }
  return privy;
}

/**
 * Server-side version of requireAuth using Privy.
 */
export async function requireAuth(): Promise<string | null> {
  try {
    const headerList = await headers();
    const cookie = headerList.get('cookie');
    const authHeader = headerList.get('authorization');
    
    let accessToken: string | null = null;

    if (authHeader?.startsWith('Bearer ')) {
      accessToken = authHeader.substring(7);
    } else if (cookie) {
      const match = cookie.match(/privy-token=([^;]+)/);
      if (match && match[1]) accessToken = match[1];
    }

    if (!accessToken) return null;

    const verifiedClaims = await getPrivy().verifyAccessToken(accessToken);
    return verifiedClaims.userId;
  } catch (error) {
    console.error('[Auth] Privy verification failed:', error);
    return null;
  }
}
