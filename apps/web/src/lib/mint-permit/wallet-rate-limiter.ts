import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

interface Result {
  limited: boolean;
  retryAfter?: number;
}

const WINDOW_MS = 3_600_000;

let upstash: Ratelimit | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  upstash = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(1, "1 h"),
    prefix: "ratelimit:mint-permit:wallet",
  });
}

const memMap = new Map<string, number>();

export async function checkWalletRateLimit(wallet: string): Promise<Result> {
  if (upstash) {
    const { success, reset } = await upstash.limit(wallet);
    if (!success) {
      return { limited: true, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
    }
    return { limited: false };
  }
  const now = Date.now();
  const last = memMap.get(wallet);
  if (last !== undefined && now - last < WINDOW_MS) {
    return { limited: true, retryAfter: Math.ceil((WINDOW_MS - (now - last)) / 1000) };
  }
  memMap.set(wallet, now);
  return { limited: false };
}

export function __resetWalletRateLimiterForTests() {
  memMap.clear();
}
