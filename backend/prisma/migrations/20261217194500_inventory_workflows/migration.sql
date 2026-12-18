ALTER TABLE "StockMovement"
  ADD COLUMN "warehouseId" UUID,
  ADD COLUMN "idempotencyKey" VARCHAR(120);

CREATE UNIQUE INDEX "StockMovement_idempotencyKey_key"
  ON "StockMovement"("idempotencyKey");
CREATE INDEX "StockMovement_warehouseId_itemId_occurredAt_idx"
  ON "StockMovement"("warehouseId", "itemId", "occurredAt");
ALTER TABLE "StockMovement"
  ADD CONSTRAINT "StockMovement_warehouseId_fkey"
  FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "StockAdjustment"
  ADD COLUMN "warehouseId" UUID,
  ADD COLUMN "createdById" UUID;
CREATE INDEX "StockAdjustment_warehouseId_createdAt_idx"
  ON "StockAdjustment"("warehouseId", "createdAt");
ALTER TABLE "StockAdjustment"
  ADD CONSTRAINT "StockAdjustment_warehouseId_fkey"
  FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "StockAdjustment"
  ADD CONSTRAINT "StockAdjustment_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "StockTransfer"
  ADD COLUMN "createdById" UUID,
  ADD COLUMN "processedAt" TIMESTAMP(3);
CREATE INDEX "StockTransfer_status_createdAt_idx"
  ON "StockTransfer"("status", "createdAt");
ALTER TABLE "StockTransfer"
  ADD CONSTRAINT "StockTransfer_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "GoodsReceiving"
  ADD COLUMN "warehouseId" UUID,
  ADD COLUMN "createdById" UUID;
CREATE INDEX "GoodsReceiving_status_receivedAt_idx"
  ON "GoodsReceiving"("status", "receivedAt");
ALTER TABLE "GoodsReceiving"
  ADD CONSTRAINT "GoodsReceiving_warehouseId_fkey"
  FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GoodsReceiving"
  ADD CONSTRAINT "GoodsReceiving_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "GoodsIssue"
  ADD COLUMN "warehouseId" UUID,
  ADD COLUMN "createdById" UUID;
CREATE INDEX "GoodsIssue_status_issuedAt_idx"
  ON "GoodsIssue"("status", "issuedAt");
ALTER TABLE "GoodsIssue"
  ADD CONSTRAINT "GoodsIssue_warehouseId_fkey"
  FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "GoodsIssue"
  ADD CONSTRAINT "GoodsIssue_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "StockReturn" (
  "id" UUID NOT NULL,
  "returnNumber" VARCHAR(40) NOT NULL,
  "returnType" VARCHAR(20) NOT NULL,
  "warehouseId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'draft',
  "reason" VARCHAR(500) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  CONSTRAINT "StockReturn_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StockReturn_returnNumber_key" ON "StockReturn"("returnNumber");
CREATE INDEX "StockReturn_status_createdAt_idx" ON "StockReturn"("status", "createdAt");
ALTER TABLE "StockReturn"
  ADD CONSTRAINT "StockReturn_warehouseId_fkey"
  FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockReturn"
  ADD CONSTRAINT "StockReturn_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "StockReturnItem" (
  "id" UUID NOT NULL,
  "stockReturnId" UUID NOT NULL,
  "itemId" UUID NOT NULL,
  "quantity" DECIMAL(19,6) NOT NULL,
  CONSTRAINT "StockReturnItem_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "StockReturnItem"
  ADD CONSTRAINT "StockReturnItem_stockReturnId_fkey"
  FOREIGN KEY ("stockReturnId") REFERENCES "StockReturn"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockReturnItem"
  ADD CONSTRAINT "StockReturnItem_itemId_fkey"
  FOREIGN KEY ("itemId") REFERENCES "InventoryItem"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
