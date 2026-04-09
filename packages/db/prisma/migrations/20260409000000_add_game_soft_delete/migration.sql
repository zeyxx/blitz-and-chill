-- RGPD Art. 5(1)(e) — Limitation de rétention
-- Adds soft-delete support to Game. Records are never hard-deleted;
-- a scheduled job sets deletedAt after the 7-year retention period.
ALTER TABLE "Game" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Game_deletedAt_idx" ON "Game"("deletedAt");
