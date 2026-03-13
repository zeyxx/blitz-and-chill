import type { Socket } from "socket.io";
import { prisma } from "@blitzchill/db";
import { log } from "../utils/logger.js";

/** Extends socket.data with auth fields. */
export interface AuthSocketData {
  userId: string | null;
  username: string | null;
}

/**
 * Socket.IO middleware that verifies a Better Auth session token.
 * If valid, attaches userId + username to socket.data.
 * If missing or invalid, socket.data.userId = null (anonymous — still allowed).
 */
export async function authMiddleware(
  socket: Socket,
  next: (err?: Error) => void
): Promise<void> {
  const token = socket.handshake.auth?.token as string | undefined;

  if (!token) {
    socket.data.userId = null;
    socket.data.username = null;
    next();
    return;
  }

  try {
    // Look up the session token directly in the database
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
    log.error("auth", "middleware error", err);
    // Don't block connection on auth failure — allow anonymous
    socket.data.userId = null;
    socket.data.username = null;
    next();
  }
}
