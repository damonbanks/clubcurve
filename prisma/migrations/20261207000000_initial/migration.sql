-- CreateTable
CREATE TABLE "Shot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "sessionStartedAtUtc" DATETIME NOT NULL,
    "sessionEndedAtUtc" DATETIME,
    "sourceTimezone" TEXT NOT NULL,
    "sessionType" TEXT NOT NULL,
    "sourceMode" TEXT,
    "location" TEXT,
    "notes" TEXT,
    "sourceType" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "clubName" TEXT NOT NULL,
    "sourceClubKey" TEXT NOT NULL,
    "sourceClubName" TEXT NOT NULL,
    "sourceShotIndex" INTEGER NOT NULL,
    "sourceRowNumber" INTEGER NOT NULL,
    "recordedAt" DATETIME,
    "fileHash" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "adapterVersion" TEXT NOT NULL,
    "importedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawValues" JSONB NOT NULL,
    "latestSource" JSONB,
    "importReceipts" JSONB,
    "ballSpeedMph" REAL,
    "clubSpeedMph" REAL,
    "smashFactor" REAL,
    "launchAngleDegrees" REAL,
    "launchDirectionDegrees" REAL,
    "spinRateRpm" REAL,
    "spinAxisDegrees" REAL,
    "backSpinRpm" REAL,
    "sideSpinRpm" REAL,
    "apexHeightYards" REAL,
    "carryDistanceYards" REAL,
    "totalDistanceYards" REAL,
    "offlineDistanceYards" REAL,
    "landingAngleDegrees" REAL,
    "clubPathDegrees" REAL,
    "faceAngleDegrees" REAL,
    "attackAngleDegrees" REAL,
    "dynamicLoftDegrees" REAL,
    "impactHorizontalMm" REAL,
    "impactVerticalMm" REAL
);

-- CreateIndex
CREATE INDEX "Shot_sessionId_sourceRowNumber_idx" ON "Shot"("sessionId", "sourceRowNumber");

-- CreateIndex
CREATE INDEX "Shot_clubId_idx" ON "Shot"("clubId");

-- CreateIndex
CREATE INDEX "Shot_sourceType_sourceClubKey_importedAt_idx" ON "Shot"("sourceType", "sourceClubKey", "importedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Shot_sessionStartedAtUtc_clubId_sourceShotIndex_key" ON "Shot"("sessionStartedAtUtc", "clubId", "sourceShotIndex");

-- CreateIndex
CREATE UNIQUE INDEX "Shot_fileHash_sourceRowNumber_key" ON "Shot"("fileHash", "sourceRowNumber");

-- Index the rows used to record completed imports, including overlap-only imports.
CREATE INDEX "Shot_receipt_rows_idx" ON "Shot"("id") WHERE "importReceipts" IS NOT NULL;
