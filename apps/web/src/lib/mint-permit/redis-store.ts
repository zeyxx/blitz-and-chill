import { Redis } from "@upstash/redis";

let _redis: Redis | null = null;

export function getRedisClient(): Redis | null {
  if (_redis !== null) return _redis;

  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }

  _redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  return _redis;
}

export function __resetRedisForTests() {
  _redis = null;
}
