/**
 * Sovereign analytics endpoint — fire-and-forget anonymous events.
 *
 * No IP captured, no UA stored, no userId linkage. Caller passes only:
 * - name: event name (whitelisted server-side)
 * - sessionId: client-generated uuid (rotated every 30d)
 * - device: "mobile" | "desktop"
 * - payload: small context blob
 *
 * Returns 204 No Content. Always.
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@blitzchill/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

const ALLOWED_EVENTS = new Set([
  "game_completed",
  "puzzle_attempted",
  "personality_revealed",
  "mint_completed",
  "tribe_visited",
  "learn_started",
  "invite_link_opened",
  "invite_link_converted",
]);

const MAX_PAYLOAD_BYTES = 512;

export async function POST(request: NextRequest) {
  // Rate-limit on IP (IP is used here only for abuse prevention, NOT persisted).
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return new NextResponse(null, { status: 204 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const b = body as Record<string, unknown>;

  if (
    typeof b.name !== "string" ||
    !ALLOWED_EVENTS.has(b.name) ||
    typeof b.sessionId !== "string" ||
    b.sessionId.length < 8 ||
    b.sessionId.length > 64
  ) {
    return new NextResponse(null, { status: 204 });
  }

  const device =
    b.device === "mobile" || b.device === "desktop" ? b.device : null;

  let payload: unknown = null;
  if (b.payload && typeof b.payload === "object") {
    const serialized = JSON.stringify(b.payload);
    if (serialized.length <= MAX_PAYLOAD_BYTES) payload = b.payload;
  }

  try {
    await prisma.analyticsEvent.create({
      data: {
        name: b.name,
        sessionId: b.sessionId,
        device,
        payload: payload as never,
      },
    });
  } catch (error) {
    // Never surface — analytics is best-effort.
    console.error("[analytics] insert failed:", error);
  }

  return new NextResponse(null, { status: 204 });
}
