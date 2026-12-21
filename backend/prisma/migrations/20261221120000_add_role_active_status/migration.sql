ALTER TABLE "Role" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "Role_isActive_name_idx" ON "Role"("isActive", "name");
