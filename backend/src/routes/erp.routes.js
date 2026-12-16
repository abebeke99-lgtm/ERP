const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { erpHandler, listJournalEntries, createJournalEntry, postJournalEntry, voidJournalEntry, trialBalance, exportReport } = require("../controllers/erp.controller");

const router = express.Router();
router.use(requireAuth);

router.get("/accounting/journals", authorize("administrator", "finance_accounting_officer", "auditor"), listJournalEntries);
router.post("/accounting/journals", authorize("administrator", "finance_accounting_officer"), createJournalEntry);
router.post("/accounting/journals/:id/post", authorize("administrator", "finance_accounting_officer"), postJournalEntry);
router.post("/accounting/journals/:id/void", authorize("administrator", "finance_accounting_officer"), voidJournalEntry);
router.get("/accounting/trial-balance", authorize("administrator", "finance_accounting_officer", "auditor"), trialBalance);
router.get("/reports/export/:format", authorize("administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer"), exportReport);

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
  purchaseRequests: ["administrator", "procurement_officer", "employee", "auditor"],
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

for (const [moduleName, roles] of Object.entries(moduleRoles)) {
  const readOnly = ["audit", "employeeDocuments", "leaveBalances", "salaryStructures", "payroll", "payslips", "stock", "stockMovements", "stockAdjustments", "stockAlerts", "goodsReceiving", "goodsIssues", "receivables", "payables", "dashboard"].includes(moduleName);
  const appendOnly = moduleName === "payments";
  router.use(`/${moduleName}`, authorize(...roles));
  router.get(`/${moduleName}/dashboard`, (req, res, next) => erpHandler(moduleName, "dashboard")(req, res, next));
  if (moduleName !== "dashboard") {
    router.get(`/${moduleName}`, (req, res, next) => erpHandler(moduleName, "list")(req, res, next));
  }
  if (!readOnly) {
    const createAuthorization = appendOnly
      ? authorize("administrator", "finance_accounting_officer")
      : moduleName === "purchaseRequests"
        ? authorize("administrator", "procurement_officer", "employee")
        : authorize(...(moduleWriteRoles[moduleName] || roles));
    router.post(`/${moduleName}`, createAuthorization, (req, res, next) => erpHandler(moduleName, "create")(req, res, next));
  }
  if (moduleName !== "dashboard") {
    router.get(`/${moduleName}/:id`, (req, res, next) => erpHandler(moduleName, "get")(req, res, next));
  }
  if (!readOnly && !appendOnly) {
    const mutationAuthorization = authorize(...(moduleWriteRoles[moduleName] || roles));
    router.patch(`/${moduleName}/:id`, mutationAuthorization, (req, res, next) => erpHandler(moduleName, "update")(req, res, next));
    router.delete(`/${moduleName}/:id`, mutationAuthorization, (req, res, next) => erpHandler(moduleName, "delete")(req, res, next));
  }
}

module.exports = router;
module.exports.moduleRoles = moduleRoles;
module.exports.moduleWriteRoles = moduleWriteRoles;
