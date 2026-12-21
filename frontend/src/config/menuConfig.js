import { getErpModuleSlug, getErpModuleSlugFromPermission } from "../services/erpModule.js";

function slugify(value) {
  return value.toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function page(label, description, options = {}) {
  return {
    type: "page",
    label,
    slug: options.slug || slugify(label),
    description,
    icon: options.icon || "file",
    pageType: options.pageType || "workspace",
    moduleSlug: options.moduleSlug,
    taskView: options.taskView,
    leaveAction: options.leaveAction,
<<<<<<< HEAD
=======
<<<<<<< HEAD
    workflow: options.workflow
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    workflow: options.workflow,
    inventoryWorkflow: options.inventoryWorkflow,
    financialReport: options.financialReport,
    tradeWorkflow: options.tradeWorkflow,
    payrollView: options.payrollView
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  };
}

function group(label, children, icon) {
  return { type: "group", label, slug: slugify(label), icon, children };
}

function withPaths(items, prefix, ancestors = []) {
  return items.map((item) => {
    if (item.type === "group") {
      return {
        ...item,
        children: withPaths(item.children, prefix, [...ancestors, item.slug])
      };
    }

    const pathSegments = [...ancestors, item.slug];
    return {
      ...item,
      path: `/${prefix}/${pathSegments.join("/")}`,
      accessKey: `/${prefix}/${pathSegments.join("/")}`
    };
  });
}

export function flattenMenu(items, ancestors = []) {
  return items.flatMap((item) => {
    if (item.type === "group") {
      return flattenMenu(item.children, [...ancestors, item.label]);
    }
    return [{ ...item, breadcrumbs: [...ancestors, item.label] }];
  });
}

function makeRole({
  roleSlug,
  roleName,
  prefix,
  cards,
  charts,
  panels = [],
  menu
}) {
  const items = withPaths(menu, prefix);
  const pages = flattenMenu(items);
  const dashboardPath = pages.find((item) => item.pageType === "dashboard").path;
  const profilePath = pages.find((item) => item.pageType === "profile").path;

  return {
    roleSlug,
    roleName,
    prefix,
    dashboardPath,
    profilePath,
    cards,
    charts,
    panels,
    items,
    pages
  };
}

function permissionResource(moduleName) {
  return moduleName.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function filterItemsByPermissions(items, permissions) {
  return items.reduce((visible, item) => {
    if (item.type === "group") {
      const children = filterItemsByPermissions(item.children, permissions);
      if (children.length) visible.push({ ...item, children });
      return visible;
    }

    if (item.pageType === "workspace" && item.path) {
      const moduleName = item.moduleSlug || getErpModuleSlug(item.path);
      if (moduleName && !permissions.has(`${permissionResource(moduleName)}:read`)) return visible;
    }
    if (item.pageType === "inventoryWorkflows" && item.moduleSlug
      && !permissions.has(`${permissionResource(item.moduleSlug)}:read`)) return visible;
    if (item.pageType === "payrollRuns" && item.moduleSlug
      && !permissions.has(`${permissionResource(item.moduleSlug)}:read`)) return visible;
    if (item.pageType === "tradeWorkflows" && item.moduleSlug
      && !permissions.has(`${permissionResource(item.moduleSlug)}:read`)) return visible;
    if (item.pageType === "financialReports" && item.moduleSlug
      && !permissions.has(`${permissionResource(item.moduleSlug)}:read`)) return visible;
    visible.push(item);
    return visible;
  }, []);
}

function customModulePages(user) {
  if (!Array.isArray(user.permissions)) return [];
  const resources = new Set(user.permissions.flatMap((permission) => {
    if (typeof permission !== "string") return [];
    const [resource, action] = permission.split(":");
    return action === "read" && resource && resource !== "dashboard" ? [resource] : [];
  }));
  return [...resources].sort().map((resource) => {
    const moduleSlug = getErpModuleSlugFromPermission(resource);
    if (!moduleSlug) return null;
    const label = resource.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    const inventoryResources = new Set([
      "goods_receiving",
      "goods_issues",
      "stock_transfers",
      "stock_adjustments",
      "stock_returns",
      "stock_movements",
      "stock_valuation"
    ]);
    const financialResources = new Map([
      ["general_ledger", "ledger"],
      ["trial_balance", "trial-balance"],
      ["financial_statements", "balance-sheet"],
      ["financial_periods", "periods"]
    ]);
    return page(label, `Open the ${label} workspace.`, {
      slug: `modules/${moduleSlug}`,
      pageType: inventoryResources.has(resource)
        ? "inventoryWorkflows"
        : financialResources.has(resource) ? "financialReports" : "erpModule",
      moduleSlug,
      inventoryWorkflow: inventoryResources.has(resource) ? resource : undefined,
      financialReport: financialResources.get(resource),
      icon: "file"
    });
  }).filter(Boolean);
}

const dashboard = page("Dashboard", "Role-specific ERP overview.", { icon: "dashboard", pageType: "dashboard" });
const profile = page("My Profile", "View the signed-in user's own profile and security settings.", { icon: "profile", pageType: "profile" });
const reports = page("Reports", "Reports will appear when the reporting API is available.", { icon: "reports" });
const taskWorkspace = group("Tasks & To-Do", [
  page("My Tasks", "Manage tasks assigned to or created by you.", { icon: "tasks", pageType: "taskManagement", taskView: "mine" }),
  page("To-Do Management", "Manage tasks within your role and department scope.", { icon: "checklist", pageType: "taskManagement", taskView: "all" }),
  page("Task Calendar", "View and schedule tasks by day, week, or month.", { icon: "calendar", pageType: "taskCalendar" }),
  page("Upcoming Deadlines", "Review tasks due within the next seven days.", { icon: "alerts", pageType: "taskDeadlines" }),
  page("Completed Tasks", "Review completed tasks in your authorized scope.", { icon: "completed", pageType: "taskCompleted" }),
  page("Notifications", "Review task assignments and reminders for your account.", { icon: "notifications", pageType: "notifications" })
], "tasks");

export const roleMenus = Object.freeze({
  administrator: makeRole({
    roleSlug: "administrator",
    roleName: "Administrator",
    prefix: "admin",
    cards: ["Total Users", "Active Users", "Total Employees", "Total Customers", "Total Revenue", "Total Expenses", "Total Inventory Value", "Pending Approvals"],
    charts: ["Monthly Revenue vs Expenses", "Department Statistics", "Sales Overview", "Inventory Overview"],
    panels: ["System Alerts", "Recent Activities", "Pending Approvals"],
    menu: [
      dashboard,
      taskWorkspace,
      page("Task Assignment & Monitoring", "Assign and monitor tasks across authorized teams.", { icon: "tasks", pageType: "taskManagement", taskView: "all" }),
      group("User Management", [
        page("All Users", "Search, create, update, suspend, and manage user accounts.", { pageType: "adminUsers" }),
        page("Add User", "Create an account and assign its role and department.", { pageType: "adminUsers" }),
        page("Active Users", "Review active user accounts.", { pageType: "adminUsers" }),
        page("Inactive Users", "Review invited and suspended user accounts.", { pageType: "adminUsers" }),
        page("Suspended Accounts", "Review accounts suspended by an administrator.", { pageType: "adminUsers" })
      ], "users"),
      group("Roles & Permissions", [
        page("All Roles", "Manage system and custom roles.", { pageType: "adminRoles" }),
        page("Create Role", "Create a role and select its permissions.", { pageType: "adminRoles" }),
<<<<<<< HEAD
        page("Permission Catalog", "Manage permission definitions for assignment to roles.", { pageType: "adminPermissions" }),
        page("Role Permissions", "View and manage role-to-permission assignments in a matrix.", { pageType: "adminRolePermissions" })
      ], "roles"),
      page("Audit Logs", "Review administrative and security audit activity.", { icon: "audit", pageType: "adminAuditLogs" }),
=======
        page("Permission Catalog", "Manage permission definitions for assignment to roles.", { pageType: "adminPermissions" })
      ], "roles"),
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
      group("Departments", [
        page("Departments", "Manage the department directory, hierarchy, and managers.", { pageType: "adminDepartments" })
      ], "departments"),
      page("Finance Overview", "Organization-wide finance overview. Finance reporting APIs are not available yet.", { icon: "finance" }),
      page("Accounting Overview", "Open the accounting workspace.", { icon: "accounting" }),
      group("Accounting", [
        page("Chart of Accounts", "Manage the chart of accounts.", { moduleSlug: "accounting" }),
        page("Journal Entries", "Create balanced journals, post them, or reverse posted entries.", { moduleSlug: "journalEntries" }),
        page("General Ledger", "Review posted general-ledger transactions.", { pageType: "financialReports", moduleSlug: "generalLedger", financialReport: "ledger" }),
        page("Trial Balance", "Review balances from posted journal entries.", { pageType: "financialReports", moduleSlug: "trialBalance", financialReport: "trial-balance" }),
        page("Financial Statements", "Review balance sheet, income statement, and cash flow.", { pageType: "financialReports", moduleSlug: "financialStatements", financialReport: "balance-sheet" })
      ], "accounting"),
      page("HR Overview", "Organization-wide HR overview. HR reporting APIs are not available yet.", { icon: "hr" }),
      page("Leave Requests", "Review and manage authorized employee leave requests.", { icon: "attendance", pageType: "leaveManagement" }),
      page("Inventory Overview", "Organization-wide stock overview. Inventory reporting APIs are not available yet.", { icon: "inventory" }),
      group("Stock Workflows", [
        page("Stock Receipts", "Create and post warehouse stock receipts.", { pageType: "inventoryWorkflows", moduleSlug: "goodsReceiving", inventoryWorkflow: "receipts" }),
        page("Stock Issues", "Create and post warehouse stock issues.", { pageType: "inventoryWorkflows", moduleSlug: "goodsIssues", inventoryWorkflow: "issues" }),
        page("Stock Transfers", "Transfer stock between warehouses.", { pageType: "inventoryWorkflows", moduleSlug: "stockTransfers", inventoryWorkflow: "transfers" }),
        page("Stock Adjustments", "Record signed stock-count adjustments.", { pageType: "inventoryWorkflows", moduleSlug: "stockAdjustments", inventoryWorkflow: "adjustments" }),
        page("Stock Returns", "Create and post customer or supplier stock returns.", { pageType: "inventoryWorkflows", moduleSlug: "stockReturns", inventoryWorkflow: "returns" }),
        page("Stock Valuation", "Review stock quantities and current-cost valuation.", { pageType: "inventoryWorkflows", moduleSlug: "stockValuation", inventoryWorkflow: "valuation" }),
        page("Stock Movement History", "Review the immutable stock movement ledger.", { pageType: "inventoryWorkflows", moduleSlug: "stockMovements", inventoryWorkflow: "movements" })
      ], "stock"),
      page("Procurement Overview", "Organization-wide procurement overview. Procurement reporting APIs are not available yet.", { icon: "procurement" }),
      page("Sales Overview", "Organization-wide sales overview. Sales reporting APIs are not available yet.", { icon: "sales" }),
      page("Purchase Orders", "Create purchase orders, approve them, receive goods, and record the supplier invoice.", { icon: "orders", pageType: "tradeWorkflows", moduleSlug: "purchases", tradeWorkflow: "purchase-orders" }),
      page("Sales Orders", "Create sales orders, approve, deliver, invoice, and record customer payments.", { icon: "sales", pageType: "tradeWorkflows", moduleSlug: "sales", tradeWorkflow: "sales-orders" }),
      page("Customer Overview", "Organization-wide customer overview. Customer APIs are not available yet.", { icon: "customers" }),
      page("Audit & Activity Logs", "Review audit evidence: who did what, and when.", { icon: "audit", pageType: "erpModule", moduleSlug: "audit" }),
      page("Payroll Processing", "Run monthly payroll with Ethiopian income tax and pension.", { icon: "payroll", pageType: "payrollRuns", moduleSlug: "payroll", payrollView: "runs" }),
      reports,
      page("System Settings", "Review system settings. The settings API is not available yet.", { icon: "settings", pageType: "settings" }),
      profile
    ]
  }),

  finance_accounting_officer: makeRole({
    roleSlug: "finance_accounting_officer",
    roleName: "Finance/Accounting Officer",
    prefix: "finance",
    cards: ["Total Income", "Total Expenses", "Net Balance", "Total Budget", "Pending Payments", "Accounts Receivable", "Accounts Payable"],
    charts: ["Income vs Expenses", "Monthly Cash Flow", "Budget vs Actual"],
    menu: [
      dashboard,
      taskWorkspace,
      group("Finance Management", [
        page("Finance Overview", "Review finance summaries. The finance-summary API is not available yet."),
        page("Budgets", "Review budgets. The budget API is not available yet."),
        page("Income", "Review income records. The income API is not available yet."),
        page("Expenses", "Review expense records. The expense API is not available yet."),
        page("Cash Flow", "Review cash-flow records. The cash-flow API is not available yet."),
        page("Budget vs Actual", "Compare budget and actuals. The finance-report API is not available yet.")
      ], "finance"),
      group("Accounting Management", [
        page("Chart of Accounts", "Create, review, and update the chart of accounts."),
        page("Journal Entries", "Create balanced journal entries and post or void drafts."),
<<<<<<< HEAD
        page("General Ledger", "Review posted general-ledger transactions.", { pageType: "financialReports", moduleSlug: "generalLedger", financialReport: "ledger" }),
        page("Trial Balance", "Review balances from posted general-ledger entries.", { pageType: "financialReports", moduleSlug: "trialBalance", financialReport: "trial-balance" }),
        page("Financial Statements", "Review balance sheet, income statement, and cash flow from posted entries.", { pageType: "financialReports", moduleSlug: "financialStatements", financialReport: "balance-sheet" })
=======
<<<<<<< HEAD
        page("General Ledger", "Review general-ledger postings. The ledger API is not available yet."),
        page("Trial Balance", "Review balances from posted general-ledger entries."),
        page("Financial Statements", "Review financial statements. The financial-statement API is not available yet.")
=======
        page("General Ledger", "Review posted general-ledger transactions.", { pageType: "financialReports", moduleSlug: "generalLedger", financialReport: "ledger" }),
        page("Trial Balance", "Review balances from posted general-ledger entries.", { pageType: "financialReports", moduleSlug: "trialBalance", financialReport: "trial-balance" }),
        page("Financial Statements", "Review balance sheet, income statement, and cash flow from posted entries.", { pageType: "financialReports", moduleSlug: "financialStatements", financialReport: "balance-sheet" })
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
      ], "accounting"),
      page("Accounts Receivable", "Review receivables. The receivables API is not available yet.", { icon: "receivable" }),
      page("Accounts Payable", "Review payables. The payables API is not available yet.", { icon: "payable" }),
      page("Payment Records", "Review payment records. The payment API is not available yet.", { icon: "payments" }),
      page("Payroll Payment Overview", "Review and approve payroll runs and post them to accounting.", { icon: "payroll", pageType: "payrollRuns", moduleSlug: "payroll", payrollView: "runs" }),
      page("Financial Reports", "Review financial reports. The reporting API is not available yet.", { icon: "reports" }),
      profile
    ]
  }),

  auditor: makeRole({
    roleSlug: "auditor",
    roleName: "Auditor",
    prefix: "auditor",
    cards: ["Total Activities", "Transactions Reviewed", "Pending Audits", "Audit Findings", "Critical Alerts"],
    charts: ["Activities by Module", "Transactions by Period", "Audit Findings by Status"],
    menu: [
      dashboard,
      taskWorkspace,
      group("Audit Management", [
        page("Audit Overview", "Review audit summaries. The audit API is not available yet."),
        page("Activity Logs", "Review audit evidence: who did what, and when.", { pageType: "erpModule", moduleSlug: "audit" }),
        page("Audit Trails", "Review audit evidence: who did what, and when.", { pageType: "erpModule", moduleSlug: "audit" }),
        page("Audit Findings", "Review audit findings. The audit-finding API is not available yet."),
        page("Audit Reports", "Review audit reports. The reporting API is not available yet.")
      ], "audit"),
      group("Financial Review", [
        page("Income Transactions", "Read-only review of income transactions. The income API is not available yet."),
        page("Expense Transactions", "Read-only review of expense transactions. The expense API is not available yet."),
        page("Journal Entries", "Read-only review of journal entries. The journal API is not available yet."),
        page("Payments", "Read-only review of payments. The payment API is not available yet."),
        page("General Ledger", "Read-only review of posted ledger entries.", { pageType: "financialReports", moduleSlug: "generalLedger", financialReport: "ledger" }),
        page("Trial Balance", "Read-only review of posted trial-balance data.", { pageType: "financialReports", moduleSlug: "trialBalance", financialReport: "trial-balance" }),
        page("Financial Statements", "Read-only review of ledger-based statements.", { pageType: "financialReports", moduleSlug: "financialStatements", financialReport: "balance-sheet" })
      ], "finance"),
      group("Inventory Review", [
        page("Stock Movements", "Read-only review of posted stock movement history.", { pageType: "inventoryWorkflows", moduleSlug: "stockMovements", inventoryWorkflow: "movements" }),
        page("Stock Adjustments", "Read-only review of stock adjustments.", { pageType: "inventoryWorkflows", moduleSlug: "stockAdjustments", inventoryWorkflow: "adjustments" }),
        page("Inventory Transactions", "Review stock receipts, issues, transfers, returns, and valuation.", { pageType: "inventoryWorkflows", moduleSlug: "stockMovements", inventoryWorkflow: "movements" })
      ], "inventory"),
      group("Procurement Review", [
        page("Purchase Requests", "Read-only review of purchase requests. The procurement API is not available yet."),
        page("Purchase Orders", "Read-only review of purchase orders. The procurement API is not available yet."),
        page("Goods Receiving", "Review and post warehouse goods receipts.", { pageType: "inventoryWorkflows", moduleSlug: "goodsReceiving", inventoryWorkflow: "receipts" })
      ], "procurement"),
      group("Sales Review", [
        page("Sales Orders", "Read-only review of sales orders. The sales API is not available yet."),
        page("Invoices", "Read-only review of invoices. The invoice API is not available yet."),
        page("Payments", "Read-only review of sales payments. The payment API is not available yet.")
      ], "sales"),
      group("HR Review", [
        page("Payroll Review", "Read-only review of payroll records.", { pageType: "payrollRuns", moduleSlug: "payroll", payrollView: "runs" }),
        page("Attendance Review", "Read-only review of attendance records. The attendance API is not available yet.")
      ], "hr"),
      reports,
      profile
    ]
  }),

  hr_manager: makeRole({
    roleSlug: "hr_manager",
    roleName: "HR Manager",
    prefix: "hr",
    cards: ["Total Employees", "Active Employees", "Present Today", "Absent Today", "Pending Leave Requests", "Monthly Payroll"],
    charts: ["Employee Distribution", "Attendance Statistics", "Monthly Payroll"],
    menu: [
      dashboard,
      taskWorkspace,
      page("Task Assignment & Monitoring", "Assign and monitor HR team tasks within your department.", { icon: "tasks", pageType: "taskManagement", taskView: "all" }),
      group("Employee Management", [
        page("All Employees", "Review employee records. The employee API is not available yet."),
        page("Add Employee", "Create an employee record. The employee API is not available yet."),
        page("Employee Categories", "Review employee categories. The HR setup API is not available yet."),
        page("Departments", "Review HR departments. The department API is not available yet."),
        page("Employee Documents", "Review employee documents. The document API is not available yet.")
      ], "users"),
      group("Attendance Management", [
        page("Daily Attendance", "Review daily attendance. The attendance API is not available yet."),
        page("Attendance Records", "Review attendance history. The attendance API is not available yet."),
        page("Monthly Attendance", "Review monthly attendance. The attendance-report API is not available yet."),
        page("Overtime", "Review overtime. The overtime API is not available yet.")
      ], "attendance"),
      group("Leave Management", [
        page("Leave Requests", "Review and approve employee leave requests.", { pageType: "leaveManagement" }),
        page("Pending Approvals", "Review and decide pending employee leave requests.", { pageType: "leaveManagement", leaveAction: "pending" }),
        page("Leave Types", "Review available leave types and annual allowances.", { pageType: "leaveTypes" }),
        page("Leave Balance", "Review leave balances. The leave-balance API is not available yet.")
      ], "leave"),
      group("Payroll Management", [
        page("Salary Structure", "Set each employee's monthly base salary.", { pageType: "payrollRuns", moduleSlug: "payroll", payrollView: "salaries" }),
        page("Payroll Processing", "Run monthly payroll with Ethiopian income tax and pension.", { pageType: "payrollRuns", moduleSlug: "payroll", payrollView: "runs" }),
        page("Payroll History", "Review past payroll runs.", { pageType: "payrollRuns", moduleSlug: "payroll", payrollView: "runs" }),
        page("Payslips", "Review payslips. The payslip API is not available yet.")
      ], "payroll"),
      page("HR Reports", "Review HR reports. The reporting API is not available yet.", { icon: "reports" }),
      profile
    ]
  }),

  store_keeper: makeRole({
    roleSlug: "store_keeper",
    roleName: "Store Keeper",
    prefix: "store",
    cards: ["Total Items", "Total Stock Quantity", "Inventory Value", "Low Stock Items", "Out of Stock Items", "Pending Goods Receiving"],
    charts: ["Stock In vs Stock Out", "Inventory by Category", "Monthly Stock Movement"],
    menu: [
      dashboard,
      taskWorkspace,
      group("Inventory Management", [
        page("Inventory Overview", "Review inventory summaries. The inventory API is not available yet."),
        page("All Items", "Review item records. The item API is not available yet."),
        page("Add Item", "Create an item record. The item API is not available yet."),
        page("Categories", "Review inventory categories. The category API is not available yet."),
        page("Units of Measurement", "Review units of measurement. The inventory-setup API is not available yet.")
      ], "inventory"),
      group("Stock Management", [
        page("Stock In", "Create and post warehouse stock receipts.", { pageType: "inventoryWorkflows", moduleSlug: "goodsReceiving", inventoryWorkflow: "receipts" }),
        page("Stock Out", "Create and post warehouse stock issues.", { pageType: "inventoryWorkflows", moduleSlug: "goodsIssues", inventoryWorkflow: "issues" }),
        page("Stock Transfers", "Transfer stock between warehouses with a transactional movement history.", { pageType: "inventoryWorkflows", moduleSlug: "stockTransfers", inventoryWorkflow: "transfers" }),
        page("Stock Adjustments", "Record signed stock-count adjustments with an idempotency key.", { pageType: "inventoryWorkflows", moduleSlug: "stockAdjustments", inventoryWorkflow: "adjustments" }),
        page("Stock Movement History", "Review the immutable stock movement ledger.", { pageType: "inventoryWorkflows", moduleSlug: "stockMovements", inventoryWorkflow: "movements" }),
        page("Stock Valuation", "Review current stock quantities and value by warehouse.", { pageType: "inventoryWorkflows", moduleSlug: "stockValuation", inventoryWorkflow: "valuation" })
      ], "stock"),
      page("Low Stock Alerts", "Review low-stock alerts. The alert API is not available yet.", { icon: "alerts" }),
      page("Purchase Requests", "Review purchase requests. The procurement API is not available yet.", { icon: "purchase" }),
      page("Goods Receiving", "Review and post incoming goods receipts.", { icon: "receiving", pageType: "inventoryWorkflows", moduleSlug: "goodsReceiving", inventoryWorkflow: "receipts" }),
      page("Goods Issue Notes", "Review and post warehouse issue notes.", { icon: "issue", pageType: "inventoryWorkflows", moduleSlug: "goodsIssues", inventoryWorkflow: "issues" }),
      page("Inventory Reports", "Review inventory reports. The reporting API is not available yet.", { icon: "reports" }),
      profile
    ]
  }),

  procurement_officer: makeRole({
    roleSlug: "procurement_officer",
    roleName: "Procurement Officer",
    prefix: "procurement",
    cards: ["Total Suppliers", "New Purchase Requests", "Pending Approvals", "Active Purchase Orders", "Goods Awaiting Delivery", "Completed Purchases"],
    charts: ["Monthly Procurement", "Purchase Orders by Status", "Supplier Performance"],
    menu: [
      dashboard,
      taskWorkspace,
      group("Supplier Management", [
        page("All Suppliers", "Review suppliers. The supplier API is not available yet."),
        page("Add Supplier", "Create a supplier record. The supplier API is not available yet."),
        page("Supplier Categories", "Review supplier categories. The supplier setup API is not available yet.")
      ], "suppliers"),
      group("Purchase Requests", [
        page("All Requests", "Review purchase requests. The request API is not available yet."),
        page("Pending Requests", "Review pending purchase requests. The request API is not available yet."),
        page("Approved Requests", "Review approved purchase requests. The request API is not available yet."),
        page("Rejected Requests", "Review rejected purchase requests. The request API is not available yet.")
      ], "purchase"),
      group("Quotations", [
        page("Request for Quotation", "Prepare requests for supplier quotations. The quotation API is not available yet."),
        page("Supplier Quotations", "Review supplier quotations. The quotation API is not available yet."),
        page("Quotation Comparison", "Compare supplier quotations. The comparison API is not available yet.")
      ], "quotations"),
      group("Purchase Orders", [
        page("Purchase Orders", "Create purchase orders, approve them, receive goods, and record the supplier invoice.", { icon: "orders", pageType: "tradeWorkflows", moduleSlug: "purchases", tradeWorkflow: "purchase-orders" })
      ], "orders"),
      page("Goods Receiving", "Review and post received goods.", { icon: "receiving", pageType: "inventoryWorkflows", moduleSlug: "goodsReceiving", inventoryWorkflow: "receipts" }),
      page("Supplier Invoices", "Review supplier invoices. The supplier-invoice API is not available yet.", { icon: "invoice" }),
      page("Procurement Tracking", "Review procurement workflow stages. The workflow API is not available yet.", {
        icon: "tracking",
        workflow: ["Purchase Request", "Procurement Review", "Supplier Quotations", "Approval", "Purchase Order", "Goods Receiving", "Supplier Invoice", "Finance Payment"]
      }),
      page("Procurement Reports", "Review procurement reports. The reporting API is not available yet.", { icon: "reports" }),
      profile
    ]
  }),

  sales_officer: makeRole({
    roleSlug: "sales_officer",
    roleName: "Sales Officer",
    prefix: "sales",
    cards: ["Total Customers", "Total Sales", "Monthly Sales", "Pending Orders", "Unpaid Invoices", "Completed Orders"],
    charts: ["Monthly Sales", "Sales by Product", "Sales by Customer", "Invoice Status"],
    menu: [
      dashboard,
      taskWorkspace,
      group("Customer Management", [
        page("All Customers", "Review customers. The customer API is not available yet."),
        page("Add Customer", "Create a customer record. The customer API is not available yet."),
        page("Customer Categories", "Review customer categories. The customer setup API is not available yet.")
      ], "customers"),
      group("Sales Management", [
        page("Sales Overview", "Review sales summaries. The sales-summary API is not available yet.", {
          workflow: ["Customer", "Quotation", "Sales Order", "Stock Check", "Goods Issue", "Delivery", "Invoice", "Payment"]
        }),
        page("Quotations", "Review quotations. The quotation API is not available yet."),
        page("Sales Orders", "Create sales orders, approve, deliver, invoice, and record customer payments.", { pageType: "tradeWorkflows", moduleSlug: "sales", tradeWorkflow: "sales-orders" }),
        page("Delivery & Dispatch", "Review delivery and dispatch. The delivery API is not available yet."),
        page("Invoices", "Review customer invoices. The invoice API is not available yet."),
        page("Returns & Credit Notes", "Create and post customer returns to inventory.", { pageType: "inventoryWorkflows", moduleSlug: "stockReturns", inventoryWorkflow: "returns" })
      ], "sales"),
      page("Customer History", "Review customer history. The customer-history API is not available yet.", { icon: "history" }),
      page("Payment Tracking", "Review payment status. The payment API is not available yet.", { icon: "payments" }),
      page("Sales Reports", "Review sales reports. The reporting API is not available yet.", { icon: "reports" }),
      profile
    ]
  }),

  employee: makeRole({
    roleSlug: "employee",
    roleName: "Employee",
    prefix: "employee",
    cards: ["My Leave Balance", "Attendance This Month", "Pending Leave Requests", "Purchase Request Status", "Latest Payslip"],
    charts: [],
    menu: [
      dashboard,
      taskWorkspace,
      profile,
      page("My Attendance", "View only the signed-in employee's attendance. The attendance API is not available yet.", { icon: "attendance" }),
      group("Leave Request", [
        page("New Leave Request", "Submit a leave request for your employee profile.", { pageType: "leaveRequests", leaveAction: "create" }),
        page("My Leave Requests", "View, edit, or cancel your employee leave requests.", { pageType: "leaveRequests", leaveAction: "mine" }),
        page("Leave Balance", "View only the signed-in employee's leave balance. The leave-balance API is not available yet.")
      ], "leave"),
      group("Purchase Request", [
        page("New Purchase Request", "Submit a purchase request. The employee procurement API is not available yet."),
        page("My Purchase Requests", "View only the signed-in employee's purchase requests. The request API is not available yet.")
      ], "purchase"),
      page("My Payslips", "View only the signed-in employee's payslips. The payslip API is not available yet.", { icon: "payroll" }),
      page("My Requests", "View only the signed-in employee's requests. The request API is not available yet.", { icon: "requests" }),
      page("Change Password", "Change the signed-in user's password.", { icon: "security", pageType: "profile" })
    ]
  })
});

export function getRoleMenu(user) {
  if (!user?.role?.slug) return null;
  if (roleMenus[user.role.slug]) {
    const roleMenu = roleMenus[user.role.slug];
    if (!Array.isArray(user.permissions)) return roleMenu;
    const items = filterItemsByPermissions(roleMenu.items, new Set(user.permissions));
    return { ...roleMenu, items, pages: flattenMenu(items) };
  }
  if (!/^[a-z][a-z0-9_]{1,39}$/.test(user.role.slug)) return null;
  return makeRole({
    roleSlug: user.role.slug,
    roleName: user.role.name || "Custom role",
    prefix: user.role.slug,
    cards: ["My Tasks", "Pending Tasks", "Completed Tasks", "Upcoming Deadlines"],
    charts: [],
    menu: [dashboard, taskWorkspace, ...customModulePages(user), profile]
  });
}

export function findPageByPath(roleConfig, path) {
  return roleConfig?.pages.find((item) => item.path === path) || null;
}
