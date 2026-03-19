import type { Socket } from "socket.io";
import { prisma } from "@blitzchill/db";
import { log } from "../utils/logger.js";

/** Extends socket.data with auth fields. */
export interface AuthSocketData {
  userId: string | null;
  username: string | null;
}

/** Cookie name used by Better Auth for session tokens. */
const SESSION_COOKIE_NAME = "better-auth.session_token";

/** Parse a specific cookie value from a raw cookie header string. */
function parseCookie(cookieHeader: string, name: string): string | null {
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

/**
 * Socket.IO middleware that verifies a Better Auth session via HttpOnly cookie.
 *
 * - No cookie / no token → anonymous (next() with no error)
 * - Invalid or expired token → anonymous (next() with no error)
 * - DB error → REJECT connection (next(Error)) — do NOT silently degrade
 */
export async function authMiddleware(
  socket: Socket,
  next: (err?: Error) => void
): Promise<void> {
  const cookieHeader = socket.handshake.headers.cookie ?? "";
  const token = parseCookie(cookieHeader, SESSION_COOKIE_NAME);

  if (!token) {
    socket.data.userId = null;
    socket.data.username = null;
    next();
    return;
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      log.debug("auth", `invalid/expired token for ${socket.id}`);
      socket.data.userId = null;
      socket.data.username = null;
      next();
      return;
    }

    socket.data.userId = session.user.id;
    socket.data.username = session.user.name;
    log.debug("auth", `authenticated ${session.user.name} (${socket.id})`);
    next();
  } catch (err) {
    log.error("auth", "database error during auth — rejecting connection", err);
    next(new Error("auth_unavailable"));
  }
}
