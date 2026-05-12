-- CreateTable
CREATE TABLE "PersonalityCard" (
    "id" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "archetypeId" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "assetAddress" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonalityCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PersonalityCard_assetAddress_key" ON "PersonalityCard"("assetAddress");

-- CreateIndex
CREATE INDEX "PersonalityCard_archetypeId_confidence_idx" ON "PersonalityCard"("archetypeId", "confidence" DESC);

-- CreateIndex
CREATE INDEX "PersonalityCard_walletAddress_idx" ON "PersonalityCard"("walletAddress");
