import { NextRequest, NextResponse } from "next/server";
import { PrivyClient } from "@privy-io/node";
import { prisma } from "@blitzchill/db";

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || "missing";
const PRIVY_APP_SECRET = process.env.PRIVY_APP_SECRET || "missing";

let privy: any = null;
function getPrivy() {
  if (!privy) {
    privy = new (PrivyClient as any)(PRIVY_APP_ID, PRIVY_APP_SECRET);
  }
  return privy;
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

    const privyUser = await getPrivy().getUser(userId);

    const user = await prisma.user.upsert({
      where: { id: userId },
      update: {
        name: privyUser.google?.name || privyUser.discord?.username || privyUser.wallet?.address || "User",
        image: privyUser.google?.picture || null,
      },
      create: {
        id: userId,
        name: privyUser.google?.name || privyUser.discord?.username || privyUser.wallet?.address || "User",
        email: privyUser.email?.address || privyUser.google?.email || `${userId}@privy.user`,
        image: privyUser.google?.picture || null,
      },
    });

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("[API] Privy sync error:", error);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
