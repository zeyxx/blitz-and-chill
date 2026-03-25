/**
 * Seed puzzles from Lichess CSV into the database.
 *
 * Usage:
 *   npx tsx packages/db/scripts/seed-puzzles.ts --file ./lichess_db_puzzle.csv --count 20000
 *
 * CSV format (from https://database.lichess.org/):
 *   PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
 *
 * Download first:
 *   curl -O https://database.lichess.org/lichess_db_puzzle.csv.zst
 *   zstd -d lichess_db_puzzle.csv.zst
 */

import { PrismaClient } from "@prisma/client";
import { createReadStream } from "fs";
import { createInterface } from "readline";

const prisma = new PrismaClient();

interface PuzzleRow {
  id: string;
  fen: string;
  moves: string;
  rating: number;
  ratingDeviation: number;
  popularity: number;
  nbPlays: number;
  themes: string;
  gameUrl: string;
  openingTags: string;
}

function parseArgs() {
  const args = process.argv.slice(2);
  let file = "./lichess_db_puzzle.csv";
  let count = 20000;
  let minPopularity = -100;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--file" && args[i + 1]) file = args[++i]!;
    if (args[i] === "--count" && args[i + 1]) count = parseInt(args[++i]!, 10);
    if (args[i] === "--min-popularity" && args[i + 1]) minPopularity = parseInt(args[++i]!, 10);
  }

  return { file, count, minPopularity };
}

async function main() {
  const { file, count, minPopularity } = parseArgs();

  console.log(`Reading puzzles from ${file}...`);
  console.log(`Target: ${count} puzzles with popularity >= ${minPopularity}`);

  // First pass: collect puzzles sorted by popularity
  const puzzles: PuzzleRow[] = [];
  const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  let lineNum = 0;
  let isHeader = true;

  for await (const line of rl) {
    if (isHeader) { isHeader = false; continue; }
    lineNum++;

    const parts = line.split(",");
    if (parts.length < 10) continue;

    const popularity = parseInt(parts[5]!, 10);
    if (popularity < minPopularity) continue;

    puzzles.push({
      id: parts[0]!,
      fen: parts[1]!,
      moves: parts[2]!,
      rating: parseInt(parts[3]!, 10),
      ratingDeviation: parseInt(parts[4]!, 10),
      popularity,
      nbPlays: parseInt(parts[6]!, 10),
      themes: parts[7] ?? "",
      gameUrl: parts[8] ?? "",
      openingTags: parts[9] ?? "",
    });

    // Progress every 500k lines
    if (lineNum % 500000 === 0) {
      console.log(`  Read ${lineNum} lines, collected ${puzzles.length} puzzles...`);
    }
  }

  console.log(`Read ${lineNum} lines total, collected ${puzzles.length} eligible puzzles.`);

  // Sort by popularity (descending) and take top N
  puzzles.sort((a, b) => b.popularity - a.popularity);
  const selected = puzzles.slice(0, count);

  console.log(`Selected top ${selected.length} puzzles by popularity.`);
  console.log(`  Rating range: ${selected[selected.length - 1]?.rating ?? 0} - ${selected[0]?.rating ?? 0}`);

  // Batch insert in chunks
  const BATCH_SIZE = 1000;
  let inserted = 0;

  for (let i = 0; i < selected.length; i += BATCH_SIZE) {
    const batch = selected.slice(i, i + BATCH_SIZE);

    await prisma.puzzle.createMany({
      data: batch.map((p) => ({
        id: p.id,
        fen: p.fen,
        moves: p.moves,
        rating: p.rating,
        ratingDeviation: p.ratingDeviation,
        popularity: p.popularity,
        nbPlays: p.nbPlays,
        themes: p.themes,
        openingTags: p.openingTags,
        gameUrl: p.gameUrl,
      })),
      skipDuplicates: true,
    });

    inserted += batch.length;
    console.log(`  Seeded ${inserted}/${selected.length} puzzles...`);
  }

  const total = await prisma.puzzle.count();
  console.log(`\nDone! Total puzzles in DB: ${total}`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
