const { prisma } = require("../config/database");
const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MODULES = {
  budgets: { model: "budget", fields: ["name", "departmentId", "amount", "currency", "periodStart", "periodEnd", "status"], required: ["name", "amount", "periodStart", "periodEnd"], dates: ["periodStart", "periodEnd"], search: ["name", "status"], includes: { department: true } },
  finance: { model: "income", fields: ["reference", "amount", "currency", "receivedAt", "description"], required: ["amount"], dates: ["receivedAt"], search: ["reference", "description"], includes: {} },
  cashflow: { model: "cashFlow", fields: ["flowType", "category", "amount", "currency", "occurredAt", "description"], required: ["flowType", "category", "amount"], dates: ["occurredAt"], search: ["flowType", "category", "description"], includes: { recordedBy: { select: { id: true, username: true, email: true } } }, actorField: "recordedById" },
  expenses: { model: "expense", fields: ["reference", "departmentId", "amount", "currency", "description", "incurredAt"], required: ["amount", "description"], dates: ["incurredAt"], search: ["reference", "description"], includes: { department: true, createdBy: { select: { id: true, username: true, email: true } } }, actorField: "createdById" },
  receivables: { model: "accountReceivable", fields: ["customerId", "invoiceId", "balance", "dueAt", "status"], required: ["customerId", "invoiceId", "balance", "dueAt"], dates: ["dueAt"], search: ["status"], includes: { customer: true, invoice: true }, readOnly: true },
  payables: { model: "accountPayable", fields: ["supplierId", "invoiceId", "balance", "dueAt", "status"], required: ["supplierId", "invoiceId", "balance", "dueAt"], dates: ["dueAt"], search: ["status"], includes: { supplier: true, invoice: true }, readOnly: true },
  accounting: { model: "account", fields: ["code", "name", "type", "currency", "isActive"], required: ["code", "name", "type"], booleans: ["isActive"], search: ["code", "name", "type"], includes: {} },
  audit: { model: "auditLog", fields: [], search: ["action", "resource"], includes: { actor: { select: { id: true, username: true, email: true } } }, readOnly: true, orderBy: { occurredAt: "desc" } },
  employees: { model: "employee", fields: ["employeeNumber", "userId", "departmentId", "branchId", "jobTitle", "hireDate", "employmentStatus", "phone", "address"], required: ["employeeNumber"], dates: ["hireDate"], search: ["employeeNumber", "jobTitle", "phone", "address"], includes: { department: true, branch: true, user: { select: { id: true, username: true, email: true } } } },
  employeeDocuments: { model: "employeeDocument", fields: [], search: ["name", "employee.employeeNumber"], includes: { employee: { select: { id: true, employeeNumber: true, user: { select: { id: true, username: true, email: true } } } } }, readOnly: true },
  attendance: { model: "attendance", fields: ["employeeId", "workDate", "checkIn", "checkOut", "status", "notes"], required: ["employeeId", "workDate"], dates: ["workDate", "checkIn", "checkOut"], search: ["status", "notes", "employee.employeeNumber"], includes: { employee: true }, actorField: "recordedById", ownerRelation: { employee: { userId: true } }, ownerRoles: ["employee"] },
  leaveBalances: { model: "leaveBalance", fields: [], search: ["employee.employeeNumber", "leaveType.name"], includes: { employee: true, leaveType: true }, readOnly: true, ownerRelation: { employee: { userId: true } }, ownerRoles: ["employee"] },
  salaryStructures: { model: "salaryStructure", fields: [], search: ["employee.employeeNumber"], includes: { employee: true }, readOnly: true },
  payroll: { model: "payroll", fields: [], search: ["employee.employeeNumber", "status"], includes: { employee: true }, readOnly: true, ownerRelation: { employee: { userId: true } }, ownerRoles: ["employee"] },
  payslips: { model: "payslip", fields: [], search: ["employee.employeeNumber"], includes: { employee: true, payroll: true }, readOnly: true, ownerRelation: { employee: { userId: true } }, ownerRoles: ["employee"] },
  products: { model: "inventoryItem", fields: ["sku", "name", "categoryId", "unitId", "description", "unitCost", "reorderLevel", "isActive"], required: ["sku", "name"], booleans: ["isActive"], search: ["sku", "name", "description"], includes: { category: true, unit: true } },
  inventory: { model: "inventoryItem", fields: ["sku", "name", "categoryId", "unitId", "description", "unitCost", "reorderLevel", "isActive"], required: ["sku", "name"], booleans: ["isActive"], search: ["sku", "name", "description"], includes: { category: true, unit: true, stocks: { include: { warehouse: true } } } },
  stock: { model: "stock", fields: [], search: ["item.name", "warehouse.name"], includes: { item: true, warehouse: true }, readOnly: true },
  stockMovements: { model: "stockMovement", fields: [], search: ["item.name", "sourceType"], includes: { item: true, createdBy: { select: { id: true, username: true, email: true } } }, readOnly: true, orderBy: { occurredAt: "desc" } },
  stockAdjustments: { model: "stockAdjustment", fields: [], search: ["item.name", "reason"], includes: { item: true }, readOnly: true, orderBy: { createdAt: "desc" } },
  stockAlerts: { model: "stockAlert", fields: ["status"], search: ["item.name", "status"], includes: { item: true }, readOnly: true, orderBy: { createdAt: "desc" } },
  warehouses: { model: "warehouse", fields: ["name", "code", "branchId"], required: ["name", "code"], search: ["name", "code"], includes: { branch: true } },
  procurement: { model: "supplier", fields: ["name", "email", "phone", "address", "status"], required: ["name"], search: ["name", "email", "phone", "address"], includes: {} },
  suppliers: { model: "supplier", fields: ["name", "email", "phone", "address", "status"], required: ["name"], search: ["name", "email", "phone", "address"], includes: {} },
  purchaseRequests: { model: "purchaseRequest", fields: ["requestNumber", "supplierId", "departmentId", "status", "requestedAt"], required: ["requestNumber"], dates: ["requestedAt"], search: ["requestNumber", "status"], includes: { supplier: true, department: true, items: { include: { item: true } } }, actorField: "createdById", ownerField: "createdById", ownerRoles: ["employee"] },
  purchases: { model: "purchaseOrder", fields: ["orderNumber", "supplierId", "status", "orderedAt"], required: ["orderNumber", "supplierId"], dates: ["orderedAt"], search: ["orderNumber", "status"], includes: { supplier: true }, actorField: "createdById" },
  quotations: { model: "quotation", fields: ["number", "supplierId", "customerId", "amount", "currency", "status"], required: ["number"], search: ["number", "status"], includes: { supplier: true, customer: true } },
  goodsReceiving: { model: "goodsReceiving", fields: ["receiptNumber", "supplierId", "purchaseOrderId", "receivedAt", "status"], dates: ["receivedAt"], search: ["receiptNumber", "status"], includes: { supplier: true, purchaseOrder: true, items: { include: { item: true } } }, readOnly: true },
  goodsIssues: { model: "goodsIssue", fields: ["status"], search: ["issueNumber", "status"], includes: { items: { include: { item: true } } }, readOnly: true },
  sales: { model: "salesOrder", fields: ["orderNumber", "customerId", "status", "orderedAt"], required: ["orderNumber", "customerId"], dates: ["orderedAt"], search: ["orderNumber", "status"], includes: { customer: true }, actorField: "createdById" },
  deliveries: { model: "delivery", fields: ["deliveryNumber", "salesOrderId", "deliveredAt", "status"], required: ["deliveryNumber", "salesOrderId"], dates: ["deliveredAt"], search: ["deliveryNumber", "status"], includes: { salesOrder: { include: { customer: true } } } },
  salesQuotations: { model: "salesQuotation", fields: ["quoteNumber", "customerId", "status", "total", "validUntil"], required: ["quoteNumber", "customerId"], dates: ["validUntil"], search: ["quoteNumber", "status"], includes: { customer: true } },
  invoices: { model: "invoice", fields: ["invoiceNumber", "customerId", "salesOrderId", "issuedAt", "dueAt", "total", "currency", "status"], required: ["invoiceNumber", "customerId", "total"], dates: ["issuedAt", "dueAt"], search: ["invoiceNumber", "status"], includes: { customer: true, salesOrder: true }, actorField: "createdById" },
  supplierInvoices: { model: "supplierInvoice", fields: ["invoiceNumber", "supplierId", "purchaseOrderId", "amount", "dueAt", "status"], required: ["invoiceNumber", "supplierId", "amount"], dates: ["dueAt"], search: ["invoiceNumber", "status"], includes: { supplier: true, purchaseOrder: true } },
  payments: { model: "payment", fields: ["paymentNumber", "invoiceId", "customerId", "supplierId", "amount", "currency", "method", "receivedAt", "status"], required: ["paymentNumber", "amount", "method"], dates: ["receivedAt"], search: ["paymentNumber", "method", "status"], includes: { invoice: true, customer: true, supplier: true }, actorField: "recordedById", appendOnly: true, orderBy: { receivedAt: "desc" } },
  customers: { model: "customer", fields: ["name", "email", "phone", "address", "categoryId"], required: ["name"], search: ["name", "email", "phone", "address"], includes: { category: true } },
  notifications: { model: "notification", fields: ["title", "message", "type", "link", "readAt", "sourceTaskId", "dedupeKey"], required: ["title", "message"], dates: ["readAt"], search: ["title", "message", "type"], includes: { user: { select: { id: true, username: true, email: true } } }, actorField: "userId", userScoped: true },
  reports: { model: "reportRun", fields: ["reportType", "parameters", "status"], required: ["reportType"], search: ["reportType", "status"], includes: { requestedBy: { select: { id: true, username: true, email: true } } }, actorField: "requestedById" },
  settings: { model: "systemSetting", fields: ["key", "value", "category", "isPublic"], required: ["key", "value"], booleans: ["isPublic"], search: ["key", "category"], includes: {}, actorField: "updatedById" }
};

const FIELD_MAX_LENGTHS = {
  name: 160,
  email: 254,
  phone: 40,
  address: 500,
  code: 30,
  type: 30,
  currency: 3,
  reference: 40,
  employeeNumber: 40,
  requestNumber: 40,
  deliveryNumber: 40,
  receiptNumber: 40,
  quoteNumber: 40,
  number: 40,
  flowType: 20,
  jobTitle: 120,
  employmentStatus: 20,
  sku: 60,
  description: 1000,
  notes: 500,
  status: 20,
  orderNumber: 40,
  invoiceNumber: 40,
  paymentNumber: 40,
  key: 120,
  category: 80,
  reportType: 80,
  method: 30,
  title: 160,
  link: 500
};

function httpError(status, message) { const error = new Error(message); error.status = status; return error; }
function validId(value) { return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
function decimalFields(body) {
  const copy = { ...body };
  for (const [key, value] of Object.entries(copy)) {
    const scale = ["quantity", "reorderLevel"].includes(key) ? 6 : 2;
    if (["amount", "unitCost", "reorderLevel", "balance", "quantity", "unitPrice", "total", "debit", "credit"].includes(key)
      && value !== null && value !== "") {
      if (!["string", "number"].includes(typeof value)
        || !new RegExp(`^\\d+(\\.\\d{1,${scale}})?$`).test(String(value))) {
        throw httpError(400, `${key} must be a non-negative decimal value.`);
      }
      copy[key] = String(value);
    }
  }
  return copy;
}
function sanitizeBody(body, config, requireFields = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw httpError(400, "A JSON request body is required.");
  const unknown = Object.keys(body).find((key) => !config.fields.includes(key));
  if (unknown) throw httpError(400, `Unsupported field: ${unknown}.`);
  const data = decimalFields(body);
  for (const field of config.required || []) {
    if ((requireFields || data[field] !== undefined) && (data[field] === undefined || data[field] === null
      || (typeof data[field] === "string" && !data[field].trim()))) {
      throw httpError(400, `${field} is required.`);
    }
  }
  for (const field of config.dates || []) {
    if (data[field] !== undefined && data[field] !== null && data[field] !== ""
      && (typeof data[field] !== "string" || Number.isNaN(Date.parse(data[field])))) {
      throw httpError(400, `${field} must be a valid date.`);
    }
  }
  for (const field of config.booleans || []) {
    if (data[field] !== undefined && typeof data[field] !== "boolean") {
      throw httpError(400, `${field} must be true or false.`);
    }
  }
  for (const [field, value] of Object.entries(data)) {
    if (value !== null
      && !["value", "parameters"].includes(field)
      && !(config.booleans || []).includes(field)
      && typeof value !== "string") {
      throw httpError(400, `${field} must be text.`);
    }
    if (field.endsWith("Id") && value !== undefined && value !== null && value !== "" && !validId(value)) {
      throw httpError(400, `${field} must be a valid record ID.`);
    }
    if (typeof value === "string" && value.length > (FIELD_MAX_LENGTHS[field] || 1000)) {
      throw httpError(400, `${field} must be at most ${FIELD_MAX_LENGTHS[field] || 1000} characters.`);
    }
  }
  if (data.email !== undefined && data.email !== null
    && (typeof data.email !== "string" || data.email.length > 254 || !EMAIL_PATTERN.test(data.email))) {
    throw httpError(400, "email must be a valid email address.");
  }
  if (data.currency !== undefined && !/^[A-Z]{3}$/.test(data.currency)) {
    throw httpError(400, "currency must be a three-letter uppercase currency code.");
  }
  return data;
}
function positiveInteger(value, fallback, maximum) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(String(value))) throw httpError(400, "Pagination values must be positive integers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw httpError(400, "Pagination values must be positive integers.");
  return Math.min(parsed, maximum);
}

function ownerScope(config, user) {
  if (!config.ownerRoles?.includes(user.role?.slug)) return null;
  if (config.ownerField) return { [config.ownerField]: user.id };
  if (config.ownerRelation) {
    return Object.fromEntries(
      Object.entries(config.ownerRelation).map(([relation, fields]) => [
        relation,
        Object.fromEntries(Object.keys(fields).map((field) => [field, user.id]))
      ])
    );
  }
  return null;
}

async function writeAudit(req, action, moduleName, resourceId, tx) {
  await tx.auditLog.create({ data: {
    actorId: req.user.id,
    actorRole: req.user.role?.slug || null,
    action: `erp.${action}`,
    resource: moduleName,
    resourceId,
    requestId: typeof req.get("x-request-id") === "string" ? req.get("x-request-id").slice(0, 100) : null
  } });
}

async function dashboard(req, res, next) {
  try {
    const role = req.user.role?.slug;
    const isAdmin = role === "administrator";
    const canViewFinance = ["administrator", "finance_accounting_officer", "auditor"].includes(role);
    const canViewSales = ["administrator", "sales_officer", "auditor"].includes(role);
    const canViewProcurement = ["administrator", "procurement_officer", "auditor"].includes(role);
    const canViewInventory = ["administrator", "store_keeper", "hr_manager"].includes(role);
    const canViewStockAlerts = ["administrator", "store_keeper", "auditor"].includes(role);
    const canViewEmployees = ["administrator", "hr_manager"].includes(role);
    const canViewCustomers = ["administrator", "sales_officer"].includes(role);
    const canViewActivity = ["administrator", "auditor"].includes(role);
    const customerPaymentWhere = {
      status: "completed",
      OR: [
        { customer: { isNot: null } },
        { invoice: { isNot: null } }
      ]
    };
    const canViewRevenue = canViewFinance || canViewSales;
    const [users, activeUsers, employees, activeEmployees, customers, inventory, sales, purchases, notifications, auditRecords, income, expense, revenue, recentActivity, lowStock, recentTransactions, salesByMonth] = await Promise.all([
      isAdmin ? prisma.user.count() : null,
      isAdmin ? prisma.user.count({ where: { status: "active" } }) : null,
      canViewEmployees ? prisma.employee.count() : null,
      canViewEmployees ? prisma.employee.count({ where: { employmentStatus: "active" } }) : null,
      canViewCustomers ? prisma.customer.count() : null,
      canViewInventory ? prisma.inventoryItem.count({ where: { isActive: true } }) : null,
      canViewSales ? prisma.salesOrder.count() : null,
      canViewProcurement ? prisma.purchaseOrder.count() : null,
      prisma.notification.count({ where: { userId: req.user.id, readAt: null } }),
      canViewActivity ? prisma.auditLog.count() : null,
      canViewFinance ? prisma.income.aggregate({ _sum: { amount: true } }) : null,
      canViewFinance ? prisma.expense.aggregate({ _sum: { amount: true } }) : null,
      canViewRevenue ? prisma.payment.aggregate({
        where: customerPaymentWhere,
        _sum: { amount: true }
      }) : null,
      canViewActivity ? prisma.activityLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { id: true, username: true } } }
      }) : [],
      canViewStockAlerts ? prisma.stockAlert.findMany({
        where: { status: "open" },
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { item: { select: { id: true, sku: true, name: true } } }
      }) : [],
      canViewRevenue ? prisma.payment.findMany({
        where: customerPaymentWhere,
        take: 10,
        orderBy: { receivedAt: "desc" },
        select: {
          id: true,
          paymentNumber: true,
          amount: true,
          currency: true,
          receivedAt: true,
          customer: { select: { name: true } },
          invoice: { select: { customer: { select: { name: true } } } }
        }
      }) : canViewProcurement ? prisma.purchaseOrder.findMany({
        take: 10,
        orderBy: { orderedAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          orderedAt: true,
          supplier: { select: { name: true } }
        }
      }) : [],
      canViewSales ? prisma.$queryRaw`
        SELECT to_char(date_trunc('month', p."receivedAt"), 'YYYY-MM') AS month,
          SUM(p.amount)::text AS revenue
        FROM "Payment" p
        LEFT JOIN "Invoice" i ON i.id = p."invoiceId"
        WHERE p.status = 'completed'
          AND (p."customerId" IS NOT NULL OR i."customerId" IS NOT NULL)
          AND p."receivedAt" >= ${new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1)}
        GROUP BY date_trunc('month', p."receivedAt")
        ORDER BY date_trunc('month', p."receivedAt")
      ` : []
    ]);
    const salesTrend = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const month = new Date();
      month.setDate(1);
      month.setMonth(month.getMonth() - offset);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
      const result = salesByMonth.find((entry) => entry.month === key);
      salesTrend.push({ month: key, revenue: result?.revenue || "0" });
    }
    const cards = Object.fromEntries(Object.entries({
      users,
      activeUsers,
      employees,
      activeEmployees,
      customers,
      inventory,
      sales,
      purchases,
      notifications,
      auditRecords,
      totalRevenue: revenue?._sum.amount?.toString() || (canViewRevenue ? "0" : undefined)
    }).filter(([, value]) => value !== null && value !== undefined));
    res.json({
      cards,
      finance: canViewFinance ? {
        income: income._sum.amount?.toString() || "0",
        expenses: expense._sum.amount?.toString() || "0"
      } : null,
      recentActivity: canViewActivity ? recentActivity : null,
      lowStock: canViewStockAlerts ? lowStock : null,
      recentTransactions: canViewRevenue || canViewProcurement ? recentTransactions : null,
      salesTrend: canViewSales ? salesTrend : null
    });
  } catch (error) { return next(error); }
}

function parseJournalAmount(value) {
  const amount = String(value ?? "0");
  if (!/^(?:0|[1-9]\d{0,16})(?:\.\d{1,2})?$/.test(amount)) {
    throw httpError(400, "Journal line amounts must be non-negative decimals with at most 2 decimal places.");
  }
  const [whole, fraction = ""] = amount.split(".");
  return {
    cents: BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0")),
    value: `${whole}.${fraction.padEnd(2, "0")}`
  };
}

function formatJournalAmount(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

async function listJournalEntries(req, res, next) {
  try {
    const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
    const limit = positiveInteger(req.query.limit, 20, 100);
    const where = {};
    if (typeof req.query.status === "string" && req.query.status.length <= 20) where.status = req.query.status;
    if (typeof req.query.search === "string" && req.query.search.length <= 100) {
      where.OR = [
        { entryNumber: { contains: req.query.search, mode: "insensitive" } },
        { memo: { contains: req.query.search, mode: "insensitive" } }
      ];
    }
    const [items, total] = await Promise.all([
      prisma.journalEntry.findMany({ where, include: { lines: { include: { account: true } }, createdBy: { select: { id: true, username: true, email: true } } }, skip: (page - 1) * limit, take: limit, orderBy: { entryDate: "desc" } }),
      prisma.journalEntry.count({ where })
    ]);
    res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function createJournalEntry(req, res, next) {
  try {
    const body = req.body || {};
    if (!body.entryNumber || !body.entryDate || !body.memo || !Array.isArray(body.lines) || body.lines.length < 2) throw httpError(400, "Entry number, date, memo, and at least two lines are required.");
    if (body.lines.length > 500) throw httpError(400, "A journal entry cannot contain more than 500 lines.");
    if (!Number.isFinite(new Date(body.entryDate).getTime())) throw httpError(400, "Journal entry date is invalid.");
    if (body.currency != null && !/^[A-Z]{3}$/.test(String(body.currency))) throw httpError(400, "Journal currency must be a three-letter uppercase code.");
    let debit = 0n; let credit = 0n;
    const lines = body.lines.map((line) => {
      if (!line || !validId(line.accountId)) throw httpError(400, "Journal line account ID is invalid.");
      const lineDebit = parseJournalAmount(line.debit);
      const lineCredit = parseJournalAmount(line.credit);
      if ((lineDebit.cents > 0n && lineCredit.cents > 0n) || (lineDebit.cents === 0n && lineCredit.cents === 0n)) throw httpError(400, "Each journal line must have either a positive debit or a positive credit, not both.");
      debit += lineDebit.cents;
      credit += lineCredit.cents;
      return { accountId: line.accountId, debit: lineDebit.value, credit: lineCredit.value, memo: typeof line.memo === "string" ? line.memo.slice(0, 500) : null };
    });
    if (debit !== credit) throw httpError(400, "Journal entry is unbalanced: total debits must equal total credits.");
    const entry = await prisma.$transaction(async (tx) => {
      const created = await tx.journalEntry.create({ data: { entryNumber: String(body.entryNumber).slice(0, 40), entryDate: new Date(body.entryDate), memo: String(body.memo).slice(0, 1000), currency: body.currency || "USD", createdById: req.user.id, status: "draft", lines: { create: lines } }, include: { lines: true } });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: "accounting.journal_create", resource: "journal_entry", resourceId: created.id } });
      return created;
    });
    res.status(201).json({ item: entry });
  } catch (error) {
    if (error.code === "P2002") return next(httpError(409, "A journal entry with the same number already exists."));
    next(error);
  }
}

async function postJournalEntry(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Journal entry ID is invalid.");
    const entry = await prisma.$transaction(async (tx) => {
      const current = await tx.journalEntry.findUnique({ where: { id: req.params.id }, include: { lines: true } });
      if (!current) throw httpError(404, "Journal entry not found.");
      if (current.status !== "draft") throw httpError(409, "Only draft journal entries can be posted.");
      const debit = current.lines.reduce((sum, line) => sum + parseJournalAmount(line.debit).cents, 0n);
      const credit = current.lines.reduce((sum, line) => sum + parseJournalAmount(line.credit).cents, 0n);
      if (debit !== credit) throw httpError(400, "Journal entry is unbalanced and cannot be posted.");
      await tx.generalLedger.createMany({ data: current.lines.map((line) => ({ journalEntryId: current.id, journalLineId: line.id, accountId: line.accountId, currency: current.currency, debit: line.debit, credit: line.credit })) });
      const posted = await tx.journalEntry.update({ where: { id: current.id }, data: { status: "posted" } });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: "accounting.journal_post", resource: "journal_entry", resourceId: current.id } });
      return posted;
    });
    res.json({ item: entry });
  } catch (error) { next(error); }
}

async function voidJournalEntry(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Journal entry ID is invalid.");
    const entry = await prisma.$transaction(async (tx) => {
      const current = await tx.journalEntry.findUnique({ where: { id: req.params.id } });
      if (!current) throw httpError(404, "Journal entry not found.");
      if (current.status !== "draft") throw httpError(409, "Posted journal entries cannot be deleted; reverse them through an approved reversal entry.");
      const updated = await tx.journalEntry.update({ where: { id: current.id }, data: { status: "void" } });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: "accounting.journal_void", resource: "journal_entry", resourceId: current.id } });
      return updated;
    });
    res.json({ item: entry });
  } catch (error) { next(error); }
}

async function trialBalance(req, res, next) {
  try {
    const rows = await prisma.generalLedger.groupBy({ by: ["accountId", "currency"], _sum: { debit: true, credit: true } });
    const accountIds = rows.map((row) => row.accountId);
    const accounts = await prisma.account.findMany({ where: { id: { in: accountIds } }, select: { id: true, code: true, name: true, type: true } });
    const accountMap = new Map(accounts.map((account) => [account.id, account]));
    const lines = rows.map((row) => ({ account: accountMap.get(row.accountId) || null, currency: row.currency, debit: row._sum.debit?.toString() || "0", credit: row._sum.credit?.toString() || "0" }));
    const totalDebits = lines.reduce((sum, line) => sum + parseJournalAmount(line.debit).cents, 0n);
    const totalCredits = lines.reduce((sum, line) => sum + parseJournalAmount(line.credit).cents, 0n);
    res.json({ asOfDate: new Date().toISOString().slice(0, 10), balanced: totalDebits === totalCredits, totalDebits: formatJournalAmount(totalDebits), totalCredits: formatJournalAmount(totalCredits), lines });
  } catch (error) { next(error); }
}

async function exportReport(req, res, next) {
  try {
    const format = String(req.params.format || "csv").toLowerCase();
    if (!["csv", "xlsx", "pdf"].includes(format)) throw httpError(400, "Report format must be csv, xlsx, or pdf.");
    const [users, employees, customers, income, expenses, inventory, orders, suppliers] = await Promise.all([
      prisma.user.count(), prisma.employee.count(), prisma.customer.count(), prisma.income.aggregate({ _sum: { amount: true } }), prisma.expense.aggregate({ _sum: { amount: true } }), prisma.inventoryItem.count(), prisma.salesOrder.count(), prisma.supplier.count()
    ]);
    const rows = [
      ["Metric", "Value"], ["Users", users], ["Employees", employees], ["Customers", customers], ["Income", income._sum.amount?.toString() || "0"], ["Expenses", expenses._sum.amount?.toString() || "0"], ["Inventory Items", inventory], ["Sales Orders", orders], ["Suppliers", suppliers]
    ];

    await prisma.reportRun.create({ data: { reportType: `smart-erp-${format}`, parameters: {}, status: "completed", requestedById: req.user.id } });

    if (format === "csv") {
      const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=smart-erp-report.csv");
      return res.send(csv);
    }

    if (format === "xlsx") {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Smart ERP Report");
      rows.forEach((row) => sheet.addRow(row));
      sheet.getRow(1).font = { bold: true }; 
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=smart-erp-report.xlsx");
      await workbook.xlsx.write(res);
      return res.end();
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=smart-erp-report.pdf");
    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);
    doc.fontSize(18).text("Smart ERP Summary Report", { align: "center" });
    doc.moveDown();
    rows.slice(1).forEach(([metric, value]) => doc.fontSize(12).text(`${metric}: ${value}`));
    doc.end();
  } catch (error) { next(error); }
}

function erpHandler(moduleName, operation) {
  if (operation === "dashboard") return dashboard;
  const config = MODULES[moduleName];
  if (!config) throw new TypeError(`Unknown ERP module: ${moduleName}`);
  const delegate = prisma[config.model];
  if (!delegate) throw new TypeError(`Prisma delegate unavailable for ERP module: ${moduleName}`);

  return async function handler(req, res, next) {
    try {
      if ((config.readOnly || (config.appendOnly && ["update", "delete"].includes(operation)))
        && ["create", "update", "delete"].includes(operation)) {
        throw httpError(403, `${moduleName} records are read-only.`);
      }
      if (operation === "list") {
        const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
        const limit = positiveInteger(req.query.limit, 20, 100);
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        if (search.length > 100) throw httpError(400, "Search text must be at most 100 characters.");
        const where = {};
        if (config.userScoped) where.userId = req.user.id;
        Object.assign(where, ownerScope(config, req.user));
        if (search && config.search.length === 0) throw httpError(400, "Search is not available for this module.");
        if (search) {
          where.OR = config.search.map((field) => {
            const condition = { contains: search, mode: "insensitive" };
            return field.split(".").reverse().reduce((nested, key) => ({ [key]: nested }), condition);
          });
        }
        if (status && config.fields.includes("status")) where.status = status;
        if (status && config.fields.includes("employmentStatus")) where.employmentStatus = status;
        if (status && config.fields.includes("isActive") && ["true", "false"].includes(status)) where.isActive = status === "true";
        const [items, total] = await Promise.all([
          delegate.findMany({ where, include: config.includes, skip: (page - 1) * limit, take: limit, orderBy: config.orderBy || { id: "asc" } }),
          delegate.count({ where })
        ]);
        return res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
      }

      if (operation === "get") {
        if (!validId(req.params.id)) throw httpError(400, "Record ID is invalid.");
        const ownerWhere = ownerScope(config, req.user);
        const item = config.userScoped || ownerWhere
          ? await delegate.findFirst({ where: { id: req.params.id, ...(config.userScoped ? { userId: req.user.id } : ownerWhere) }, include: config.includes })
          : await delegate.findUnique({ where: { id: req.params.id }, include: config.includes });
        if (!item) throw httpError(404, "Record not found.");
        return res.json({ item });
      }

      if (operation === "create") {
        const data = sanitizeBody(req.body, config, true);
        if (config.actorField) data[config.actorField] = req.user.id;
        if (moduleName === "purchaseRequests" && req.user.role?.slug === "employee") {
          data.status = "draft";
        }
        const item = await prisma.$transaction(async (tx) => {
          const created = await tx[config.model].create({ data });
          await writeAudit(req, "create", moduleName, created.id, tx);
          return created;
        });
        return res.status(201).json({ item });
      }

      if (operation === "update") {
        if (!validId(req.params.id)) throw httpError(400, "Record ID is invalid.");
        const ownerWhere = ownerScope(config, req.user);
        if (config.userScoped || ownerWhere) {
          const owned = await delegate.findFirst({ where: { id: req.params.id, ...(config.userScoped ? { userId: req.user.id } : ownerWhere) }, select: { id: true } });
          if (!owned) throw httpError(404, "Record not found.");
        }
        const data = sanitizeBody(req.body, config);
        if (config.actorField === "updatedById") data.updatedById = req.user.id;
        else if (config.actorField) delete data[config.actorField];
        if (Object.keys(data).length === 0) throw httpError(400, "At least one field is required.");
        const item = await prisma.$transaction(async (tx) => {
          const updated = await tx[config.model].update({ where: { id: req.params.id }, data });
          await writeAudit(req, "update", moduleName, updated.id, tx);
          return updated;
        });
        return res.json({ item });
      }

      if (operation === "delete") {
        if (!validId(req.params.id)) throw httpError(400, "Record ID is invalid.");
        const ownerWhere = ownerScope(config, req.user);
        if (config.userScoped || ownerWhere) {
          const owned = await delegate.findFirst({ where: { id: req.params.id, ...(config.userScoped ? { userId: req.user.id } : ownerWhere) }, select: { id: true } });
          if (!owned) throw httpError(404, "Record not found.");
        }
        await prisma.$transaction(async (tx) => {
          await tx[config.model].delete({ where: { id: req.params.id } });
          await writeAudit(req, "delete", moduleName, req.params.id, tx);
        });
        return res.status(204).end();
      }
    } catch (error) {
      if (error.code === "P2002") return next(httpError(409, "A record with the same unique value already exists."));
      if (error.code === "P2003") return next(httpError(409, "This record is referenced by other records and cannot be deleted."));
      if (error.code === "P2025") return next(httpError(404, "Record not found."));
      return next(error);
    }
  };
}

module.exports = { erpHandler, MODULES, listJournalEntries, createJournalEntry, postJournalEntry, voidJournalEntry, trialBalance, exportReport };
