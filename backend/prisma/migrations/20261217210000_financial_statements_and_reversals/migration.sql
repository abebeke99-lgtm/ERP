ALTER TABLE "Account"
  ADD COLUMN "isCashAccount" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "cashFlowCategory" VARCHAR(20);

ALTER TABLE "JournalEntry"
  ADD COLUMN "reversalOfId" UUID;
CREATE UNIQUE INDEX "JournalEntry_reversalOfId_key"
  ON "JournalEntry"("reversalOfId");
ALTER TABLE "JournalEntry"
  ADD CONSTRAINT "JournalEntry_reversalOfId_fkey"
  FOREIGN KEY ("reversalOfId") REFERENCES "JournalEntry"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
