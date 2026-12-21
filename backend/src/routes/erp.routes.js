const express = require("express");
const { requireAuth } = require("../middleware/auth");
<<<<<<< HEAD
const { authorizePermissions } = require("../middleware/authorize");
const { erpHandler, listJournalEntries, createJournalEntry, postJournalEntry, voidJournalEntry, reverseJournalEntry, trialBalance, generalLedger, financialStatement, listFinancialPeriods, createFinancialPeriod, closeFinancialPeriod, exportReport } = require("../controllers/erp.controller");
=======
<<<<<<< HEAD
const { authorize } = require("../middleware/authorize");
const { erpHandler, listJournalEntries, createJournalEntry, postJournalEntry, voidJournalEntry, trialBalance, exportReport } = require("../controllers/erp.controller");
=======
const { authorizePermissions } = require("../middleware/authorize");
const { erpHandler, listJournalEntries, createJournalEntry, postJournalEntry, voidJournalEntry, reverseJournalEntry, trialBalance, generalLedger, financialStatement, listFinancialPeriods, createFinancialPeriod, closeFinancialPeriod, exportReport } = require("../controllers/erp.controller");
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

const router = express.Router();
router.use(requireAuth);

<<<<<<< HEAD
=======
<<<<<<< HEAD
router.get("/accounting/journals", authorize("administrator", "finance_accounting_officer", "auditor"), listJournalEntries);
router.post("/accounting/journals", authorize("administrator", "finance_accounting_officer"), createJournalEntry);
router.post("/accounting/journals/:id/post", authorize("administrator", "finance_accounting_officer"), postJournalEntry);
router.post("/accounting/journals/:id/void", authorize("administrator", "finance_accounting_officer"), voidJournalEntry);
router.get("/accounting/trial-balance", authorize("administrator", "finance_accounting_officer", "auditor"), trialBalance);
router.get("/reports/export/:format", authorize("administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer"), exportReport);
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
router.get("/accounting/journals", authorizePermissions("journal_entries:read"), listJournalEntries);
router.post("/accounting/journals", authorizePermissions("journal_entries:create"), createJournalEntry);
router.post("/accounting/journals/:id/post", authorizePermissions("journal_entries:update"), postJournalEntry);
router.post("/accounting/journals/:id/void", authorizePermissions("journal_entries:update"), voidJournalEntry);
router.post("/accounting/journals/:id/reverse", authorizePermissions("journal_entries:update"), reverseJournalEntry);
router.get("/accounting/trial-balance", authorizePermissions("trial_balance:read"), trialBalance);
router.get("/accounting/ledger", authorizePermissions("general_ledger:read"), generalLedger);
router.get("/accounting/statements/:statement", authorizePermissions("financial_statements:read"), financialStatement);
router.get("/accounting/periods", authorizePermissions("financial_periods:read"), listFinancialPeriods);
router.post("/accounting/periods", authorizePermissions("financial_periods:create"), createFinancialPeriod);
router.post("/accounting/periods/:id/close", authorizePermissions("financial_periods:close"), closeFinancialPeriod);
router.get("/reports/export/:format", authorizePermissions("reports:export"), exportReport);
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

const moduleRoles = {
  budgets: ["administrator", "finance_accounting_officer"],
  finance: ["administrator", "finance_accounting_officer", "auditor"],
  cashflow: ["administrator", "finance_accounting_officer"],
  expenses: ["administrator", "finance_accounting_officer", "auditor"],
  receivables: ["administrator", "finance_accounting_officer", "auditor"],
  payables: ["administrator", "finance_accounting_officer", "auditor"],
  accounting: ["administrator", "finance_accounting_officer"],
  audit: ["administrator", "auditor"],
  employees: ["administrator", "hr_manager"],
  employeeDocuments: ["administrator", "hr_manager"],
  attendance: ["administrator", "hr_manager", "employee", "auditor"],
  leaveBalances: ["administrator", "hr_manager", "employee"],
  salaryStructures: ["administrator", "hr_manager", "finance_accounting_officer"],
  payroll: ["administrator", "hr_manager", "finance_accounting_officer", "auditor", "employee"],
  payslips: ["administrator", "hr_manager", "finance_accounting_officer", "auditor", "employee"],
  products: ["administrator", "store_keeper", "hr_manager"],
  inventory: ["administrator", "store_keeper", "hr_manager"],
  stock: ["administrator", "store_keeper", "auditor"],
  stockMovements: ["administrator", "store_keeper", "auditor"],
  stockAdjustments: ["administrator", "store_keeper", "auditor"],
  stockAlerts: ["administrator", "store_keeper", "auditor"],
  warehouses: ["administrator", "store_keeper"],
  procurement: ["administrator", "procurement_officer"],
  suppliers: ["administrator", "procurement_officer"],
<<<<<<< HEAD
  purchaseRequests: ["administrator", "procurement_officer", "employee", "auditor", "store_keeper"],
=======
  purchaseRequests: ["administrator", "procurement_officer", "employee", "auditor"],
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  purchases: ["administrator", "procurement_officer", "auditor"],
  quotations: ["administrator", "procurement_officer", "sales_officer"],
  goodsReceiving: ["administrator", "store_keeper", "procurement_officer", "auditor"],
  goodsIssues: ["administrator", "store_keeper", "auditor"],
  sales: ["administrator", "sales_officer", "auditor"],
  deliveries: ["administrator", "sales_officer"],
  salesQuotations: ["administrator", "sales_officer"],
  invoices: ["administrator", "finance_accounting_officer", "sales_officer", "auditor"],
  supplierInvoices: ["administrator", "finance_accounting_officer", "procurement_officer", "auditor"],
  payments: ["administrator", "finance_accounting_officer", "sales_officer", "auditor"],
  customers: ["administrator", "sales_officer"],
  notifications: ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer", "employee"],
  reports: ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer"],
  settings: ["administrator"],
  dashboard: ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer", "employee"]
};

const moduleWriteRoles = {
  budgets: ["administrator", "finance_accounting_officer"],
  finance: ["administrator", "finance_accounting_officer"],
  cashflow: ["administrator", "finance_accounting_officer"],
  expenses: ["administrator", "finance_accounting_officer"],
  accounting: ["administrator", "finance_accounting_officer"],
  employees: ["administrator", "hr_manager"],
  attendance: ["administrator", "hr_manager"],
  products: ["administrator", "store_keeper", "hr_manager"],
  inventory: ["administrator", "store_keeper", "hr_manager"],
  warehouses: ["administrator", "store_keeper"],
  procurement: ["administrator", "procurement_officer"],
  suppliers: ["administrator", "procurement_officer"],
  purchaseRequests: ["administrator", "procurement_officer"],
  purchases: ["administrator", "procurement_officer"],
  quotations: ["administrator", "procurement_officer", "sales_officer"],
  salesQuotations: ["administrator", "sales_officer"],
  sales: ["administrator", "sales_officer"],
  deliveries: ["administrator", "sales_officer"],
  invoices: ["administrator", "finance_accounting_officer", "sales_officer"],
  supplierInvoices: ["administrator", "finance_accounting_officer", "procurement_officer"],
  customers: ["administrator", "sales_officer"],
  settings: ["administrator"],
  reports: ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer"]
};

<<<<<<< HEAD
=======
<<<<<<< HEAD
for (const [moduleName, roles] of Object.entries(moduleRoles)) {
  const readOnly = ["audit", "employeeDocuments", "leaveBalances", "salaryStructures", "payroll", "payslips", "stock", "stockMovements", "stockAdjustments", "stockAlerts", "goodsReceiving", "goodsIssues", "receivables", "payables", "dashboard"].includes(moduleName);
  const appendOnly = moduleName === "payments";
  router.use(`/${moduleName}`, authorize(...roles));
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const readOnlyModules = new Set(["audit", "employeeDocuments", "leaveBalances", "salaryStructures", "payroll", "payslips", "stock", "stockMovements", "stockAdjustments", "stockAlerts", "goodsReceiving", "goodsIssues", "receivables", "payables", "dashboard"]);
const appendOnlyModules = new Set(["payments"]);

function permissionResource(moduleName) {
  return moduleName.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

const modulePermissionRoles = {};
for (const [moduleName, roles] of Object.entries(moduleRoles)) {
  const permissions = { read: roles };
  if (!readOnlyModules.has(moduleName)) {
    permissions.create = moduleName === "payments"
      ? ["administrator", "finance_accounting_officer"]
      : moduleName === "purchaseRequests"
<<<<<<< HEAD
        ? ["administrator", "procurement_officer", "employee", "store_keeper"]
=======
        ? ["administrator", "procurement_officer", "employee"]
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
        : moduleWriteRoles[moduleName] || roles;
    if (!appendOnlyModules.has(moduleName)) {
      permissions.update = moduleWriteRoles[moduleName] || roles;
      permissions.delete = moduleWriteRoles[moduleName] || roles;
    }
  }
  if (moduleName === "reports") permissions.export = roles;
  modulePermissionRoles[permissionResource(moduleName)] = permissions;
}
modulePermissionRoles.journal_entries = {
  read: ["administrator", "finance_accounting_officer", "auditor"],
  create: ["administrator", "finance_accounting_officer"],
  update: ["administrator", "finance_accounting_officer"]
};
modulePermissionRoles.trial_balance = {
  read: ["administrator", "finance_accounting_officer", "auditor"]
};
modulePermissionRoles.general_ledger = {
  read: ["administrator", "finance_accounting_officer", "auditor"]
};
modulePermissionRoles.financial_statements = {
  read: ["administrator", "finance_accounting_officer", "auditor"]
};
modulePermissionRoles.financial_periods = {
  read: ["administrator", "finance_accounting_officer", "auditor"],
  create: ["administrator", "finance_accounting_officer"],
  close: ["administrator", "finance_accounting_officer"]
};
modulePermissionRoles.goods_receiving.create = ["administrator", "store_keeper", "procurement_officer"];
modulePermissionRoles.goods_receiving.approve = ["administrator", "store_keeper", "procurement_officer"];
modulePermissionRoles.goods_issues.create = ["administrator", "store_keeper"];
modulePermissionRoles.goods_issues.approve = ["administrator", "store_keeper"];
modulePermissionRoles.stock_transfers = {
  read: ["administrator", "store_keeper", "auditor"],
  create: ["administrator", "store_keeper"],
  approve: ["administrator", "store_keeper"]
};
modulePermissionRoles.stock_adjustments.create = ["administrator", "store_keeper"];
modulePermissionRoles.stock_returns = {
  read: ["administrator", "store_keeper", "auditor", "sales_officer", "procurement_officer"],
  create: ["administrator", "store_keeper"],
  approve: ["administrator", "store_keeper"]
};
modulePermissionRoles.customer_returns = {
  create: ["administrator", "store_keeper", "sales_officer"]
};
modulePermissionRoles.supplier_returns = {
  create: ["administrator", "store_keeper", "procurement_officer"]
};
modulePermissionRoles.stock_valuation = {
  read: ["administrator", "store_keeper", "auditor"]
};

for (const [moduleName, roles] of Object.entries(moduleRoles)) {
  const resource = permissionResource(moduleName);
  const readOnly = readOnlyModules.has(moduleName);
  const appendOnly = appendOnlyModules.has(moduleName);
  router.use(`/${moduleName}`, authorizePermissions(`${resource}:read`));
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  router.get(`/${moduleName}/dashboard`, (req, res, next) => erpHandler(moduleName, "dashboard")(req, res, next));
  if (moduleName !== "dashboard") {
    router.get(`/${moduleName}`, (req, res, next) => erpHandler(moduleName, "list")(req, res, next));
  }
  if (!readOnly) {
<<<<<<< HEAD
    router.post(`/${moduleName}`, authorizePermissions(`${resource}:create`), (req, res, next) => erpHandler(moduleName, "create")(req, res, next));
=======
<<<<<<< HEAD
    const createAuthorization = appendOnly
      ? authorize("administrator", "finance_accounting_officer")
      : moduleName === "purchaseRequests"
        ? authorize("administrator", "procurement_officer", "employee")
        : authorize(...(moduleWriteRoles[moduleName] || roles));
    router.post(`/${moduleName}`, createAuthorization, (req, res, next) => erpHandler(moduleName, "create")(req, res, next));
=======
    router.post(`/${moduleName}`, authorizePermissions(`${resource}:create`), (req, res, next) => erpHandler(moduleName, "create")(req, res, next));
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  }
  if (moduleName !== "dashboard") {
    router.get(`/${moduleName}/:id`, (req, res, next) => erpHandler(moduleName, "get")(req, res, next));
  }
  if (!readOnly && !appendOnly) {
<<<<<<< HEAD
    router.patch(`/${moduleName}/:id`, authorizePermissions(`${resource}:update`), (req, res, next) => erpHandler(moduleName, "update")(req, res, next));
    router.delete(`/${moduleName}/:id`, authorizePermissions(`${resource}:delete`), (req, res, next) => erpHandler(moduleName, "delete")(req, res, next));
=======
<<<<<<< HEAD
    const mutationAuthorization = authorize(...(moduleWriteRoles[moduleName] || roles));
    router.patch(`/${moduleName}/:id`, mutationAuthorization, (req, res, next) => erpHandler(moduleName, "update")(req, res, next));
    router.delete(`/${moduleName}/:id`, mutationAuthorization, (req, res, next) => erpHandler(moduleName, "delete")(req, res, next));
=======
    router.patch(`/${moduleName}/:id`, authorizePermissions(`${resource}:update`), (req, res, next) => erpHandler(moduleName, "update")(req, res, next));
    router.delete(`/${moduleName}/:id`, authorizePermissions(`${resource}:delete`), (req, res, next) => erpHandler(moduleName, "delete")(req, res, next));
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  }
}

module.exports = router;
module.exports.moduleRoles = moduleRoles;
module.exports.moduleWriteRoles = moduleWriteRoles;
<<<<<<< HEAD
module.exports.modulePermissionRoles = modulePermissionRoles;
=======
<<<<<<< HEAD
=======
module.exports.modulePermissionRoles = modulePermissionRoles;
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
