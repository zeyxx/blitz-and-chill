import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@blitzchill/db";
import { headers } from "next/headers";
import { computeStats } from "@/lib/profile-utils";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const [rating, stats] = await Promise.all([
      prisma.rating.findUnique({ where: { userId } }),
      computeStats(userId),
    ]);

    return NextResponse.json({
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      },
      rating: rating ? {
        rating: Math.round(rating.rating),
        rd: Math.round(rating.rd),
        gamesPlayed: rating.gamesPlayed,
      } : null,
      stats,
    });
  } catch (error) {
    console.error("[API] GET /api/profile error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
