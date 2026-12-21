const ROUTE_MODULES = new Map([
  ["/finance/accounts-receivable", "receivables"],
  ["/finance/accounts-payable", "payables"]
]);

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const PERMISSION_MODULES = Object.freeze({
  budgets: "budgets",
  finance: "finance",
  cashflow: "cashflow",
  expenses: "expenses",
  receivables: "receivables",
  payables: "payables",
  accounting: "accounting",
  audit: "audit",
  employees: "employees",
  employee_documents: "employeeDocuments",
  attendance: "attendance",
  leave_balances: "leaveBalances",
  salary_structures: "salaryStructures",
  payroll: "payroll",
  payslips: "payslips",
  products: "products",
  inventory: "inventory",
  stock: "stock",
  stock_movements: "stockMovements",
  stock_adjustments: "stockAdjustments",
  stock_transfers: "stockTransfers",
  stock_returns: "stockReturns",
  stock_valuation: "stockValuation",
  stock_alerts: "stockAlerts",
  warehouses: "warehouses",
  procurement: "procurement",
  suppliers: "suppliers",
  purchase_requests: "purchaseRequests",
  purchases: "purchases",
  quotations: "quotations",
  goods_receiving: "goodsReceiving",
  goods_issues: "goodsIssues",
  sales: "sales",
  deliveries: "deliveries",
  sales_quotations: "salesQuotations",
  invoices: "invoices",
  supplier_invoices: "supplierInvoices",
  payments: "payments",
  customers: "customers",
  notifications: "notifications",
  reports: "reports",
  settings: "settings",
  journal_entries: "journalEntries",
  trial_balance: "trialBalance",
  general_ledger: "generalLedger",
  financial_statements: "financialStatements",
  financial_periods: "financialPeriods"
});

export function getErpModuleSlugFromPermission(resource) {
  return Object.hasOwn(PERMISSION_MODULES, resource) ? PERMISSION_MODULES[resource] : null;
}

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
export function getErpModuleSlug(pathname) {
  const normalizedRoute = pathname.toLowerCase().replace(/\/+$/, "");
  const routeModule = ROUTE_MODULES.get(normalizedRoute);
  if (routeModule) return routeModule;

  const modulePath = normalizedRoute.split("/").filter(Boolean).slice(1).join(" ");
  const normalizedPath = modulePath.replace(/[-_/]+/g, " ");
  if (/notification/i.test(normalizedPath)) return "notifications";
  if (/accounts? payable/i.test(normalizedPath)) return "payables";
  if (/accounts? receivable/i.test(normalizedPath)) return "receivables";
  if (/trial balance/i.test(normalizedPath)) return "trialBalance";
  if (/journal/i.test(normalizedPath)) return "journalEntries";
  if (/supplier invoice/i.test(normalizedPath)) return "supplierInvoices";
<<<<<<< HEAD
  if (/purchase request|my requests?$/i.test(normalizedPath)) return "purchaseRequests";
=======
  if (/purchase request/i.test(normalizedPath)) return "purchaseRequests";
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  if (/payslip/i.test(normalizedPath)) return "payslips";
  if (/salary structure/i.test(normalizedPath)) return "salaryStructures";
  if (/leave balance/i.test(normalizedPath)) return "leaveBalances";
  if (/payroll/i.test(normalizedPath)) return "payroll";
  if (/attendance/i.test(normalizedPath)) return "attendance";
  if (/employee document/i.test(normalizedPath)) return "employeeDocuments";
  if (/cash flow/i.test(normalizedPath)) return "cashflow";
  if (/budget/i.test(normalizedPath)) return "budgets";
  if (/income/i.test(normalizedPath)) return "finance";
  if (/expense/i.test(normalizedPath)) return "expenses";
  if (/accounting|account|journal|ledger|trial/i.test(normalizedPath)) return "accounting";
  if (/goods receiving/i.test(normalizedPath)) return "goodsReceiving";
  if (/sales\s+.*quotation/i.test(normalizedPath)) return "salesQuotations";
  if (/quotation/i.test(normalizedPath)) return "quotations";
  if (/delivery/i.test(normalizedPath)) return "deliveries";
  if (/invoice/i.test(normalizedPath)) return "invoices";
  if (/payment/i.test(normalizedPath)) return "payments";
  if (/customer/i.test(normalizedPath)) return "customers";
  if (/supplier/i.test(normalizedPath)) return "suppliers";
  if (/warehouse/i.test(normalizedPath)) return "warehouses";
  if (/low stock alert/i.test(normalizedPath)) return "stockAlerts";
  if (/stock adjustment/i.test(normalizedPath)) return "stockAdjustments";
  if (/stock movement|stock transaction|stock in|stock out|stock transfer/i.test(normalizedPath)) return "stockMovements";
  if (/inventory transaction/i.test(normalizedPath)) return "stockMovements";
  if (/goods issue/i.test(normalizedPath)) return "goodsIssues";
  if (/product/i.test(normalizedPath)) return "products";
  if (/purchase/i.test(normalizedPath)) return "purchases";
  if (/finance|cash/i.test(normalizedPath)) return "finance";
  if (/audit|activity/i.test(normalizedPath)) return "audit";
  if (/hr|employee|leave/i.test(normalizedPath)) return "employees";
  if (/inventory|stock|warehouse|item/i.test(normalizedPath)) return "inventory";
  if (/procurement|goods|quotation/i.test(normalizedPath)) return "procurement";
  if (/sales|invoice|delivery/i.test(normalizedPath)) return "sales";
  if (/report/i.test(normalizedPath)) return "reports";
  if (/setting/i.test(normalizedPath)) return "settings";
  return null;
}
