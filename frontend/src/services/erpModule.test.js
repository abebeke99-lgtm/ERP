import test from "node:test";
import assert from "node:assert/strict";
<<<<<<< HEAD
import { getErpModuleSlug, getErpModuleSlugFromPermission } from "./erpModule.js";
=======
<<<<<<< HEAD
import { getErpModuleSlug } from "./erpModule.js";
=======
import { getErpModuleSlug, getErpModuleSlugFromPermission } from "./erpModule.js";
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

test("ERP page paths resolve to their specific API modules", () => {
  const paths = [
    ["/finance/finance-management/budgets", "budgets"],
    ["/finance/finance-management/income", "finance"],
    ["/finance/finance-management/expenses", "expenses"],
    ["/finance/finance-management/cash-flow", "cashflow"],
    ["/finance/accounting-management/chart-of-accounts", "accounting"],
    ["/finance/accounting-management/journal-entries", "journalEntries"],
    ["/finance/accounting-management/trial-balance", "trialBalance"],
    ["/finance/accounts-receivable", "receivables"],
    ["/finance/accounts-payable", "payables"],
    ["/hr/employee-management/all-employees", "employees"],
    ["/hr/attendance-management/daily-attendance", "attendance"],
    ["/hr/payroll-management/my-payslips", "payslips"],
    ["/store/stock-management/stock-movements", "stockMovements"],
    ["/store/low-stock-alerts", "stockAlerts"],
    ["/procurement/supplier-management/all-suppliers", "suppliers"],
    ["/procurement/purchase-orders/all-purchase-orders", "purchases"],
    ["/procurement/goods-receiving", "goodsReceiving"],
    ["/sales/sales-management/quotations", "salesQuotations"],
    ["/sales/sales-management/invoices", "invoices"],
    ["/sales/payment-tracking", "payments"],
    ["/admin/system-settings", "settings"]
  ];

  for (const [pathname, expectedModule] of paths) {
    assert.equal(getErpModuleSlug(pathname), expectedModule, pathname);
  }
});

test("unmapped pages do not silently select an ERP API", () => {
  assert.equal(getErpModuleSlug("/admin/unrecognized-page"), null);
});

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("database permission resources map only to configured ERP modules", () => {
  assert.equal(getErpModuleSlugFromPermission("journal_entries"), "journalEntries");
  assert.equal(getErpModuleSlugFromPermission("trial_balance"), "trialBalance");
  assert.equal(getErpModuleSlugFromPermission("general_ledger"), "generalLedger");
  assert.equal(getErpModuleSlugFromPermission("financial_statements"), "financialStatements");
  assert.equal(getErpModuleSlugFromPermission("stock_transfers"), "stockTransfers");
  assert.equal(getErpModuleSlugFromPermission("leave_requests"), null);
  assert.equal(getErpModuleSlugFromPermission("toString"), null);
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("finance receivable and payable routes do not fall through to accounting", () => {
  assert.equal(getErpModuleSlug("/finance/accounts-receivable/"), "receivables");
  assert.equal(getErpModuleSlug("/finance/accounts-payable/"), "payables");
});

test("module resolution ignores the workspace prefix when classifying auditor pages", () => {
  assert.equal(getErpModuleSlug("/auditor/sales-review/sales-orders"), "sales");
  assert.equal(getErpModuleSlug("/auditor/inventory-review/inventory-transactions"), "stockMovements");
  assert.equal(getErpModuleSlug("/auditor/reports"), "reports");
});
