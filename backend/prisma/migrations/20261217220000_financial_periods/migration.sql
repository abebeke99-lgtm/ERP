CREATE TABLE "FinancialPeriod" (
  "id" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'open',
  "createdById" UUID NOT NULL,
  "closedById" UUID,
  "closedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FinancialPeriod_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FinancialPeriod_name_key" ON "FinancialPeriod"("name");
CREATE INDEX "FinancialPeriod_status_startDate_endDate_idx"
  ON "FinancialPeriod"("status", "startDate", "endDate");
ALTER TABLE "FinancialPeriod"
  ADD CONSTRAINT "FinancialPeriod_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialPeriod"
  ADD CONSTRAINT "FinancialPeriod_closedById_fkey"
  FOREIGN KEY ("closedById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
