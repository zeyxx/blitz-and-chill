#!/usr/bin/env node
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../../.env.local") });
dotenv.config({ path: path.join(__dirname, "../../apps/web/.env.local") });

import { PrismaClient } from "@blitzchill/db";
import fs from "fs";

const DB_URI = process.env.DATABASE_URL;

if (!DB_URI) {
  console.error("DATABASE_URL not set. Check .env.local or apps/web/.env.local");
  process.exit(1);
}

const prisma = new PrismaClient({
  datasources: { db: { url: DB_URI } },
});

async function captureMetrics() {
  try {
    const now = new Date();
    const day24hAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const week7dAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Query metrics
    const gameCount24h = await prisma.game.count({
      where: { createdAt: { gte: day24hAgo } },
    });

    const puzzleAttemptCount24h = await prisma.puzzleAttempt.count({
      where: { createdAt: { gte: day24hAgo } },
    });

    const personalityCardCount24h = await prisma.personalityCard.count({
      where: { createdAt: { gte: day24hAgo } },
    });

    // WAU = distinct users with session activity in last 7d
    const activeSessions = await prisma.session.findMany({
      where: { updatedAt: { gte: week7dAgo } },
      select: { userId: true },
      distinct: ["userId"],
    });
    const wau = activeSessions.length;

    const timestamp = now.toISOString().split("T")[0];
    const row = `${timestamp},${gameCount24h},${puzzleAttemptCount24h},${personalityCardCount24h},${wau}`;

    // Ensure header
    const csvPath = path.join(
      __dirname,
      "../../docs/metrics/daily.csv"
    );
    const header = "date,games_24h,puzzles_24h,cards_24h,wau_7d";

    if (!fs.existsSync(csvPath)) {
      fs.writeFileSync(csvPath, header + "\n");
    }

    // Append row
    fs.appendFileSync(csvPath, row + "\n");

    console.log(`✓ Metrics captured (${timestamp})`);
    console.log(`  Games (24h): ${gameCount24h}`);
    console.log(`  Puzzles (24h): ${puzzleAttemptCount24h}`);
    console.log(`  Cards (24h): ${personalityCardCount24h}`);
    console.log(`  WAU (7d): ${wau}`);
    console.log(`  Wrote to: ${csvPath}`);
  } catch (error) {
    console.error("Metric capture failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

captureMetrics();
