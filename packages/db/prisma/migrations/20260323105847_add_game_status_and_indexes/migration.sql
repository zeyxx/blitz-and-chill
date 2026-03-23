-- CreateEnum
CREATE TYPE "GameStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'ABANDONED');

-- DropIndex
DROP INDEX "Game_blackId_idx";

-- DropIndex
DROP INDEX "Game_whiteId_idx";

-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "status" "GameStatus" NOT NULL DEFAULT 'COMPLETED',
ALTER COLUMN "result" DROP NOT NULL,
ALTER COLUMN "endReason" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Game_whiteId_createdAt_idx" ON "Game"("whiteId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Game_blackId_createdAt_idx" ON "Game"("blackId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Game_status_idx" ON "Game"("status");
