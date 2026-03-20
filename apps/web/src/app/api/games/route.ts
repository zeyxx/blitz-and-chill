import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rl = await checkRateLimit(ip);
  if (rl.limited) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10));
    const pageSize = 20;

    const [games, total] = await Promise.all([
      prisma.game.findMany({
        where: {
          OR: [
            { whiteId: session.user.id },
            { blackId: session.user.id },
          ],
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          result: true,
          endReason: true,
          whiteName: true,
          blackName: true,
          whiteRating: true,
          blackRating: true,
          whiteId: true,
          blackId: true,
          timeControl: true,
          createdAt: true,
        },
      }),
      prisma.game.count({
        where: {
          OR: [
            { whiteId: session.user.id },
            { blackId: session.user.id },
          ],
        },
      }),
    ]);

    return NextResponse.json({
      games,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      total,
    });
  } catch (error) {
    console.error("[API] GET /api/games error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
