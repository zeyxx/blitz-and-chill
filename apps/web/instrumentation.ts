// Next.js instrumentation hook — runs at server startup
export async function register() {
  if (process.env.NODE_ENV === "production") {
    // F-1 + F-3: fail-loud if required secrets missing
    if (!process.env.BLITZCHILL_PERMIT_SECRET_KEY) {
      throw new Error(
        "[instrumentation] BLITZCHILL_PERMIT_SECRET_KEY required in production — oracle cannot operate without signing key"
      );
    }
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      throw new Error(
        "[instrumentation] UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN required in production — distributed stores must be available"
      );
    }
  }
}
