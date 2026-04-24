import { randomUUID } from "node:crypto";

export interface NonceStore {
  issue(): { nonce: string; exp: number };
  consume(nonce: string): boolean;
}

interface Entry {
  exp: number;
}

export function createNonceStore(opts: {
  ttlMs: number;
  capacity: number;
}): NonceStore {
  const map = new Map<string, Entry>();

  function evictIfFull() {
    while (map.size >= opts.capacity) {
      const oldestKey = map.keys().next().value;
      if (!oldestKey) return;
      map.delete(oldestKey);
    }
  }

  return {
    issue() {
      evictIfFull();
      const nonce = randomUUID();
      const exp = Date.now() + opts.ttlMs;
      map.set(nonce, { exp });
      return { nonce, exp };
    },
    consume(nonce: string) {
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
