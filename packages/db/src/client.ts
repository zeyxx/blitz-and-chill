import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Singleton PrismaClient — reused across hot reloads (dev) AND cold starts (serverless).
 * Without globalThis caching in production, each Vercel cold start creates a new
 * PrismaClient → new DB connection → pool exhaustion at scale.
 */
export const prisma = globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = prisma;
