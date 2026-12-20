ALTER TABLE "LeaveRequest"
  ADD COLUMN "reviewRemarks" VARCHAR(1000),
  ADD COLUMN "supportingDocumentUrl" VARCHAR(1000),
  ADD COLUMN "cancelledAt" TIMESTAMP(3);

INSERT INTO "LeaveType" ("id", "name", "daysPerYear", "isPaid")
VALUES
  (gen_random_uuid(), 'Annual Leave', 21, true),
  (gen_random_uuid(), 'Sick Leave', 10, true),
  (gen_random_uuid(), 'Unpaid Leave', NULL, false),
  (gen_random_uuid(), 'Maternity Leave', 90, true),
  (gen_random_uuid(), 'Paternity Leave', 10, true)
ON CONFLICT ("name") DO NOTHING;
