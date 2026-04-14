import { auth } from "@/lib/auth";
import { headers } from "next/headers";

/** Returns the authenticated userId, or null if unauthenticated. */
export async function requireAuth(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? session.user.id : null;
}
