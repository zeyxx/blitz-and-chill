import type { NextRequest } from "next/server";

const IP_RE = /^[A-Fa-f0-9:., ]+$/;

/**
 * Best-effort client IP extraction for deployments behind a trusted proxy.
 * Falls back to "unknown" when headers are missing or malformed.
 */
export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const candidate = realIp ?? forwardedFor?.split(",")[0] ?? "unknown";
  const ip = candidate.trim();

  if (!ip || ip.length > 64 || !IP_RE.test(ip)) {
    return "unknown";
  }

  return ip;
}
