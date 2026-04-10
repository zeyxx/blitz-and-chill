import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

export async function GET(request: NextRequest) {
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

    const url = new URL(request.url);
    const parsedPage = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const pageSize = 20;

    const userGamesWhere = {
      OR: [
        { whiteId: session.user.id },
        { blackId: session.user.id },
      ],
      deletedAt: null,
    };

    const [games, total] = await Promise.all([
      prisma.game.findMany({
        where: userGamesWhere,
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
      prisma.game.count({ where: userGamesWhere }),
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
