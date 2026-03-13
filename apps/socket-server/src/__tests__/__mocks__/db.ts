import { vi } from "vitest";

export const prisma = {
  session: {
    findUnique: vi.fn().mockResolvedValue(null),
  },
  rating: {
    findUnique: vi.fn().mockResolvedValue(null),
    upsert: vi.fn().mockResolvedValue({}),
  },
  game: {
    create: vi.fn().mockResolvedValue({}),
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
  },
  user: {
    findUnique: vi.fn().mockResolvedValue(null),
  },
};

export class PrismaClient {}
