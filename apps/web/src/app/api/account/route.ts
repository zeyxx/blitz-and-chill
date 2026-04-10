import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

const DELETED_USER_NAME = "Deleted User";

export async function DELETE(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Atomic: nullify game references + delete user in a single transaction
    await prisma.$transaction([
      prisma.game.updateMany({
        where: { whiteId: userId },
        data: {
          whiteId: null,
          whiteName: DELETED_USER_NAME,
          whiteRating: null,
        },
      }),
      prisma.game.updateMany({
        where: { blackId: userId },
        data: {
          blackId: null,
          blackName: DELETED_USER_NAME,
          blackRating: null,
        },
      }),
      // Delete user (cascades to Session, Account, Rating)
      prisma.user.delete({ where: { id: userId } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[API] DELETE /api/account error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
