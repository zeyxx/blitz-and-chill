import { randomUUID } from "node:crypto";
import { getRedisClient } from "./redis-store";

export interface NonceStore {
  issue(): Promise<{ nonce: string; exp: number }>;
  consume(nonce: string): Promise<boolean>;
}

interface Entry {
  exp: number;
}

export function createNonceStore(opts: {
  ttlMs: number;
  capacity: number;
}): NonceStore {
  const redis = getRedisClient();

  if (redis) {
    return {
      async issue() {
        const nonce = randomUUID();
        const exp = Date.now() + opts.ttlMs;
        const expirySeconds = Math.ceil(opts.ttlMs / 1000);
        await redis.setex(`nonce:${nonce}`, expirySeconds, JSON.stringify({ exp }));
        return { nonce, exp };
      },
      async consume(nonce: string) {
        const val = await redis.getdel(`nonce:${nonce}`);
        if (!val) return false;
        const entry = JSON.parse(val as string) as Entry;
        if (Date.now() > entry.exp) return false;
        return true;
      },
    };
  }

  const map = new Map<string, Entry>();

  function evictIfFull() {
    while (map.size >= opts.capacity) {
      const oldestKey = map.keys().next().value;
      if (!oldestKey) return;
      map.delete(oldestKey);
    }
  }

  return {
    async issue() {
      evictIfFull();
      const nonce = randomUUID();
      const exp = Date.now() + opts.ttlMs;
      map.set(nonce, { exp });
      return { nonce, exp };
    },
    async consume(nonce: string) {
      const entry = map.get(nonce);
      if (!entry) return false;
      map.delete(nonce);
      if (Date.now() > entry.exp) return false;
      return true;
    },
  };
}

let _singleton: NonceStore | null = null;
export function getNonceStore(): NonceStore {
  if (!_singleton) {
    _singleton = createNonceStore({ ttlMs: 5 * 60_000, capacity: 10_000 });
  }
  return _singleton;
}

export function __resetNonceStoreForTests() {
  _singleton = null;
}
