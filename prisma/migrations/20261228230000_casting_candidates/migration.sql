-- CreateTable
CREATE TABLE "CastingCandidate" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "productionId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'shortlisted',
    "notes" TEXT NOT NULL DEFAULT '',
    "inviteKey" TEXT NOT NULL DEFAULT '',
    "inviteMessage" TEXT NOT NULL DEFAULT '',
    "replyBy" TEXT NOT NULL DEFAULT '',
    "invitedAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "response" TEXT NOT NULL DEFAULT '',
    "responseNote" TEXT NOT NULL DEFAULT '',
    "respondedAt" TIMESTAMP(3),
    "replySeen" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CastingCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CastingCandidate_productionId_stage_idx" ON "CastingCandidate"("productionId", "stage");

-- CreateIndex
CREATE INDEX "CastingCandidate_replySeen_idx" ON "CastingCandidate"("replySeen");

-- CreateIndex
CREATE UNIQUE INDEX "CastingCandidate_submissionId_productionId_roleId_key" ON "CastingCandidate"("submissionId", "productionId", "roleId");

-- AddForeignKey
ALTER TABLE "CastingCandidate" ADD CONSTRAINT "CastingCandidate_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

