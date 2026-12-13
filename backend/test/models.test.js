const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { isMoney, toMinorUnits } = require("../src/models/shared/money");
const { isQuantity, isSignedQuantity, toMicrounits } = require("../src/models/shared/quantity");

const schemaPath = path.join(__dirname, "..", "prisma", "schema.prisma");
const migrationPath = path.join(
  __dirname, "..", "prisma", "migrations", "20261213170500_init", "migration.sql"
);

test("Prisma schema declares the Smart ERP relational domains", () => {
  const schema = fs.readFileSync(schemaPath, "utf8");
  for (const model of [
    "User", "Role", "Permission", "RolePermission", "Department", "Branch",
    "CostCenter", "Employee", "EmployeeDocument", "Task", "TaskAssignment",
    "Notification", "Attendance", "LeaveType", "LeaveRequest", "LeaveBalance",
    "SalaryStructure", "Payroll", "Payslip", "Account", "JournalEntry",
    "JournalEntryLine", "TrialBalanceSnapshot", "Budget", "Income", "Expense",
    "CashFlow", "Payment", "AccountReceivable", "AccountPayable",
    "InventoryCategory", "UnitOfMeasurement", "InventoryItem", "Warehouse",
    "Stock", "StockMovement", "StockAdjustment", "StockTransfer", "StockAlert",
    "Supplier", "PurchaseRequest", "PurchaseRequestItem", "Quotation",
    "PurchaseOrder", "PurchaseOrderItem", "GoodsReceiving", "GoodsIssue",
    "Customer", "CustomerCategory", "SalesQuotation", "SalesOrder",
    "SalesOrderItem", "Delivery", "Invoice", "CreditNote", "SupplierInvoice",
    "ActivityLog", "AuditLog", "ReportRun"
  ]) {
    assert.match(schema, new RegExp(`model ${model} \\{`), `${model} is missing from the Prisma schema`);
  }
  assert.match(schema, /provider\s*=\s*"postgresql"/);
  assert.match(schema, /@@unique\(\[resource, action\]\)/);
});

test("initial migration enforces immutable audit and ledger records", () => {
  const migration = fs.readFileSync(migrationPath, "utf8");
  for (const table of ["AuditLog", "GeneralLedger", "StockMovement"]) {
    assert.match(migration, new RegExp(`BEFORE UPDATE OR DELETE ON "${table}"`));
  }
  assert.match(migration, /GRANT USAGE ON SCHEMA public TO smart_erp_app/);
  assert.match(migration, /REVOKE UPDATE, DELETE ON "AuditLog"/);
});

test("money and quantity helpers preserve exact decimal precision", () => {
  assert.equal(isMoney("125.40"), true);
  assert.equal(isMoney("1.001"), false);
  assert.equal(toMinorUnits("125.40"), 12540n);
  assert.equal(isQuantity("3.125000"), true);
  assert.equal(isSignedQuantity("-3.125"), true);
  assert.equal(isSignedQuantity("0.000"), false);
  assert.equal(toMicrounits("3.125"), 3125000n);
});
