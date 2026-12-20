// Procurement (purchase order -> receive -> supplier invoice) and
// Sales (sales order -> delivery -> invoice -> payment) workflows.
// Money is handled in integer cents (BigInt) and quantities in micro-units.
const { prisma } = require("../config/database");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validId = (value) => typeof value === "string" && UUID.test(value);

function requiredId(value, field) {
  if (!validId(value)) throw httpError(400, `${field} must be a valid record ID.`);
  return value;
}

function parseMoney(value, field) {
  const text = String(value ?? "");
  if (!/^(?:0|[1-9]\d{0,14})(?:\.\d{1,2})?$/.test(text)) {
    throw httpError(400, `${field} must be a non-negative amount with at most 2 decimal places.`);
  }
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

function parseQuantity(value) {
  const text = String(value ?? "");
  if (!/^(?:0|[1-9]\d{0,12})(?:\.\d{1,6})?$/.test(text)) {
    throw httpError(400, "Quantity must be a positive decimal with at most 6 decimal places.");
  }
  const [whole, fraction = ""] = text.split(".");
  const micro = BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, "0"));
  if (micro === 0n) throw httpError(400, "Quantity must be greater than zero.");
  return micro;
}

const formatCents = (cents) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;

function lineTotalCents(quantity, unitPrice) {
  const micro = parseQuantity(String(quantity));
  const price = parseMoney(String(unitPrice), "Unit price");
  return (micro * price + 500000n) / 1000000n;
}

function parseLines(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 200) {
    throw httpError(400, "Between 1 and 200 order lines are required.");
  }
  return value.map((line) => {
    if (!line || typeof line !== "object" || Array.isArray(line)) throw httpError(400, "Each order line must be an object.");
    const description = typeof line.description === "string" ? line.description.trim() : "";
    if (!description || description.length > 500) throw httpError(400, "Each line needs a description of at most 500 characters.");
    const itemId = line.itemId ? requiredId(line.itemId, "Item ID") : null;
    parseQuantity(String(line.quantity));
    parseMoney(String(line.unitPrice), "Unit price");
    return { itemId, description, quantity: String(line.quantity), unitPrice: String(line.unitPrice) };
  });
}

function orderTotal(items) {
  return items.reduce((sum, item) => sum + lineTotalCents(String(item.quantity), String(item.unitPrice)), 0n);
}

function withTotal(order) {
  return { ...order, total: formatCents(orderTotal(order.items || [])) };
}

function number(prefix) {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `${prefix}-${stamp}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function paging(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

async function audit(tx, req, action, resource, resourceId, changes) {
  await tx.auditLog.create({
    data: {
      actorId: req.user.id,
      actorRole: req.user.role?.slug || "unknown",
      action: `trade.${action}`,
      resource,
      resourceId,
      changes: changes || undefined,
      requestId: typeof req.get("x-request-id") === "string" ? req.get("x-request-id").slice(0, 100) : null
    }
  });
}

// Moves a record from one status to another atomically; fails if another
// request already changed it.
async function transition(tx, model, id, from, to, extra = {}) {
  const result = await tx[model].updateMany({ where: { id, status: from }, data: { status: to, ...extra } });
  if (result.count !== 1) throw httpError(409, `Only ${from} records can move to ${to}.`);
}

// Automatic accounting. Skips quietly (returns false) when the chart of
// accounts lacks the needed accounts or the period is closed, so the business
// transaction itself is never blocked by accounting setup.
async function autoJournal(tx, req, { memo, lines }) {
  const codes = {
    receivable: process.env.ACCOUNT_AR_CODE || "1200",
    revenue: process.env.ACCOUNT_REVENUE_CODE || "4000",
    payable: process.env.ACCOUNT_AP_CODE || "2000",
    expense: process.env.ACCOUNT_PURCHASES_CODE || "5000",
    salaryExpense: process.env.ACCOUNT_SALARY_EXPENSE_CODE || "5100",
    payrollPayable: process.env.ACCOUNT_PAYROLL_PAYABLE_CODE || "2100",
    taxPayable: process.env.ACCOUNT_INCOME_TAX_PAYABLE_CODE || "2200",
    pensionPayable: process.env.ACCOUNT_PENSION_PAYABLE_CODE || "2300"
  };
  const wanted = lines.map((line) => line.account);
  const accounts = {};
  for (const key of new Set(wanted)) {
    const account = key === "cash"
      ? await tx.account.findFirst({ where: { isCashAccount: true, isActive: true }, orderBy: { code: "asc" } })
      : await tx.account.findFirst({ where: { code: codes[key], isActive: true } });
    if (!account) return false;
    accounts[key] = account;
  }
  const today = new Date();
  const closed = await tx.financialPeriod.findFirst({
    where: { status: "closed", startDate: { lte: today }, endDate: { gte: today } },
    select: { id: true }
  });
  if (closed) return false;
  const debit = lines.reduce((sum, line) => sum + line.debit, 0n);
  const credit = lines.reduce((sum, line) => sum + line.credit, 0n);
  if (debit !== credit || debit === 0n) return false;
  const entry = await tx.journalEntry.create({
    data: {
      entryNumber: number("JE"),
      entryDate: today,
      memo: memo.slice(0, 1000),
      status: "posted",
      createdById: req.user.id,
      lines: {
        create: lines.map((line) => ({
          accountId: accounts[line.account].id,
          debit: formatCents(line.debit),
          credit: formatCents(line.credit),
          memo: memo.slice(0, 500)
        }))
      }
    },
    include: { lines: true }
  });
  await tx.generalLedger.createMany({
    data: entry.lines.map((line) => ({
      journalEntryId: entry.id,
      journalLineId: line.id,
      accountId: line.accountId,
      debit: line.debit,
      credit: line.credit
    }))
  });
  await audit(tx, req, "auto_journal", "journal_entry", entry.id);
  return true;
}

function handle(fn) {
  return async (req, res, next) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error.code === "P2002") return next(httpError(409, "A record with the same unique value already exists."));
      if (error.code === "P2003") return next(httpError(409, "A referenced record does not exist."));
      return next(error);
    }
  };
}

function checkId(req) {
  return requiredId(req.params.id, "Record ID");
}

/* ------------------------------ Procurement ------------------------------ */

const poInclude = { supplier: true, items: { include: { item: true } }, receipts: true, invoices: true };

const listPurchaseOrders = handle(async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const where = {};
  if (typeof req.query.status === "string" && req.query.status) where.status = req.query.status.slice(0, 20);
  const [rows, total] = await Promise.all([
    prisma.purchaseOrder.findMany({ where, include: poInclude, orderBy: { orderedAt: "desc" }, skip, take: limit }),
    prisma.purchaseOrder.count({ where })
  ]);
  res.json({ items: rows.map(withTotal), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

const createPurchaseOrder = handle(async (req, res) => {
  const supplierId = requiredId(req.body?.supplierId, "Supplier ID");
  const lines = parseLines(req.body?.items);
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.purchaseOrder.create({
      data: { orderNumber: number("PO"), supplierId, createdById: req.user.id, status: "draft", items: { create: lines } },
      include: poInclude
    });
    await audit(tx, req, "po_create", "purchase_order", created.id);
    return created;
  });
  res.status(201).json({ item: withTotal(item) });
});

const approvePurchaseOrder = handle(async (req, res) => {
  const id = checkId(req);
  const item = await prisma.$transaction(async (tx) => {
    await transition(tx, "purchaseOrder", id, "draft", "approved");
    await audit(tx, req, "po_approve", "purchase_order", id);
    return tx.purchaseOrder.findUnique({ where: { id }, include: poInclude });
  });
  res.json({ item: withTotal(item) });
});

const cancelPurchaseOrder = handle(async (req, res) => {
  const id = checkId(req);
  const order = await prisma.purchaseOrder.findUnique({ where: { id }, select: { status: true } });
  if (!order) throw httpError(404, "Purchase order not found.");
  if (!["draft", "approved"].includes(order.status)) throw httpError(409, "Only draft or approved orders can be cancelled.");
  const item = await prisma.$transaction(async (tx) => {
    await transition(tx, "purchaseOrder", id, order.status, "cancelled");
    await audit(tx, req, "po_cancel", "purchase_order", id);
    return tx.purchaseOrder.findUnique({ where: { id }, include: poInclude });
  });
  res.json({ item: withTotal(item) });
});

// Creates a DRAFT goods receipt; the store keeper posts it on the existing
// Stock Receipts page, which updates the stock.
const receivePurchaseOrder = handle(async (req, res) => {
  const id = checkId(req);
  const warehouseId = requiredId(req.body?.warehouseId, "Warehouse ID");
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw httpError(404, "Purchase order not found.");
    const stocked = order.items.filter((line) => line.itemId);
    if (stocked.length === 0) throw httpError(400, "This order has no stock items to receive.");
    await transition(tx, "purchaseOrder", id, "approved", "received");
    const receipt = await tx.goodsReceiving.create({
      data: {
        receiptNumber: number("GRN"),
        supplierId: order.supplierId,
        purchaseOrderId: id,
        warehouseId,
        createdById: req.user.id,
        status: "draft",
        items: { create: stocked.map((line) => ({ itemId: line.itemId, quantity: line.quantity })) }
      }
    });
    await audit(tx, req, "po_receive", "purchase_order", id, { receiptId: receipt.id });
    return receipt;
  });
  res.status(201).json({ item: result });
});

const invoicePurchaseOrder = handle(async (req, res) => {
  const id = checkId(req);
  const dueDays = Number.parseInt(req.body?.dueInDays, 10);
  const due = new Date(Date.now() + (Number.isFinite(dueDays) && dueDays >= 0 && dueDays <= 365 ? dueDays : 30) * 86400000);
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.purchaseOrder.findUnique({ where: { id }, include: { items: true, invoices: true } });
    if (!order) throw httpError(404, "Purchase order not found.");
    if (order.status !== "received") throw httpError(409, "Only received orders can be invoiced.");
    if (order.invoices.length > 0) throw httpError(409, "This order already has a supplier invoice.");
    const total = orderTotal(order.items);
    const invoice = await tx.supplierInvoice.create({
      data: { invoiceNumber: number("SINV"), supplierId: order.supplierId, purchaseOrderId: id, amount: formatCents(total), dueAt: due, status: "open" }
    });
    await tx.accountPayable.create({
      data: { supplierId: order.supplierId, invoiceId: invoice.id, balance: formatCents(total), dueAt: due, status: "open" }
    });
    await transition(tx, "purchaseOrder", id, "received", "invoiced");
    const journalPosted = await autoJournal(tx, req, {
      memo: `Supplier invoice ${invoice.invoiceNumber} for ${order.orderNumber}`,
      lines: [
        { account: "expense", debit: total, credit: 0n },
        { account: "payable", debit: 0n, credit: total }
      ]
    });
    await audit(tx, req, "po_invoice", "purchase_order", id, { invoiceId: invoice.id });
    return { invoice, journalPosted };
  });
  res.status(201).json({ item: result.invoice, journalPosted: result.journalPosted });
});

/* --------------------------------- Sales --------------------------------- */

const soInclude = { customer: true, items: { include: { item: true } }, deliveries: true, invoices: true };

const listSalesOrders = handle(async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const where = {};
  if (typeof req.query.status === "string" && req.query.status) where.status = req.query.status.slice(0, 20);
  const [rows, total] = await Promise.all([
    prisma.salesOrder.findMany({ where, include: soInclude, orderBy: { orderedAt: "desc" }, skip, take: limit }),
    prisma.salesOrder.count({ where })
  ]);
  res.json({ items: rows.map(withTotal), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

const createSalesOrder = handle(async (req, res) => {
  const customerId = requiredId(req.body?.customerId, "Customer ID");
  const lines = parseLines(req.body?.items);
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.salesOrder.create({
      data: { orderNumber: number("SO"), customerId, createdById: req.user.id, status: "draft", items: { create: lines } },
      include: soInclude
    });
    await audit(tx, req, "so_create", "sales_order", created.id);
    return created;
  });
  res.status(201).json({ item: withTotal(item) });
});

function soStep(name, from, to) {
  return handle(async (req, res) => {
    const id = checkId(req);
    const item = await prisma.$transaction(async (tx) => {
      await transition(tx, "salesOrder", id, from, to);
      if (to === "delivered") {
        await tx.delivery.create({ data: { deliveryNumber: number("DLV"), salesOrderId: id, deliveredAt: new Date(), status: "delivered" } });
      }
      await audit(tx, req, name, "sales_order", id);
      return tx.salesOrder.findUnique({ where: { id }, include: soInclude });
    });
    res.json({ item: withTotal(item) });
  });
}

const approveSalesOrder = soStep("so_approve", "draft", "approved");
const deliverSalesOrder = soStep("so_deliver", "approved", "delivered");

const invoiceSalesOrder = handle(async (req, res) => {
  const id = checkId(req);
  const dueDays = Number.parseInt(req.body?.dueInDays, 10);
  const due = new Date(Date.now() + (Number.isFinite(dueDays) && dueDays >= 0 && dueDays <= 365 ? dueDays : 30) * 86400000);
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.salesOrder.findUnique({ where: { id }, include: { items: true, invoices: true } });
    if (!order) throw httpError(404, "Sales order not found.");
    if (order.status !== "delivered") throw httpError(409, "Only delivered orders can be invoiced.");
    if (order.invoices.length > 0) throw httpError(409, "This order already has an invoice.");
    const total = orderTotal(order.items);
    const invoice = await tx.invoice.create({
      data: { invoiceNumber: number("INV"), customerId: order.customerId, salesOrderId: id, createdById: req.user.id, dueAt: due, total: formatCents(total), status: "open" }
    });
    await tx.accountReceivable.create({
      data: { customerId: order.customerId, invoiceId: invoice.id, balance: formatCents(total), dueAt: due, status: "open" }
    });
    await transition(tx, "salesOrder", id, "delivered", "invoiced");
    const journalPosted = await autoJournal(tx, req, {
      memo: `Invoice ${invoice.invoiceNumber} for ${order.orderNumber}`,
      lines: [
        { account: "receivable", debit: total, credit: 0n },
        { account: "revenue", debit: 0n, credit: total }
      ]
    });
    await audit(tx, req, "so_invoice", "sales_order", id, { invoiceId: invoice.id });
    return { invoice, journalPosted };
  });
  res.status(201).json({ item: result.invoice, journalPosted: result.journalPosted });
});

const recordInvoicePayment = handle(async (req, res) => {
  const id = checkId(req);
  const amount = parseMoney(req.body?.amount, "Amount");
  if (amount === 0n) throw httpError(400, "Payment amount must be greater than zero.");
  const method = typeof req.body?.method === "string" ? req.body.method.trim().slice(0, 30) : "";
  if (!method) throw httpError(400, "Payment method is required.");
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "AccountReceivable" WHERE "invoiceId" = ${id}::uuid FOR UPDATE`;
    const receivable = await tx.accountReceivable.findUnique({ where: { invoiceId: id }, include: { invoice: true } });
    if (!receivable) throw httpError(404, "Invoice receivable not found.");
    const balance = parseMoney(String(receivable.balance), "Balance");
    if (balance === 0n) throw httpError(409, "This invoice is already paid.");
    if (amount > balance) throw httpError(400, `Payment cannot exceed the open balance of ${formatCents(balance)}.`);
    const remaining = balance - amount;
    const payment = await tx.payment.create({
      data: {
        paymentNumber: number("PAY"), invoiceId: id, customerId: receivable.customerId, amount: formatCents(amount),
        currency: receivable.invoice.currency, method, recordedById: req.user.id, status: "completed"
      }
    });
    const status = remaining === 0n ? "paid" : "partial";
    await tx.accountReceivable.update({ where: { invoiceId: id }, data: { balance: formatCents(remaining), status } });
    await tx.invoice.update({ where: { id }, data: { status } });
    const journalPosted = await autoJournal(tx, req, {
      memo: `Payment ${payment.paymentNumber} for invoice ${receivable.invoice.invoiceNumber}`,
      lines: [
        { account: "cash", debit: amount, credit: 0n },
        { account: "receivable", debit: 0n, credit: amount }
      ]
    });
    await audit(tx, req, "invoice_payment", "invoice", id, { paymentId: payment.id });
    return { payment, status, journalPosted };
  });
  res.status(201).json({ item: result.payment, invoiceStatus: result.status, journalPosted: result.journalPosted });
});

const lookups = handle(async (req, res) => {
  const [suppliers, customers, items, warehouses] = await Promise.all([
    prisma.supplier.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" }, take: 500 }),
    prisma.customer.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" }, take: 500 }),
    prisma.inventoryItem.findMany({ select: { id: true, name: true, sku: true }, orderBy: { name: "asc" }, take: 1000 }),
    prisma.warehouse.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" }, take: 200 })
  ]);
  res.json({ suppliers, customers, items, warehouses });
});

module.exports = {
  listPurchaseOrders, createPurchaseOrder, approvePurchaseOrder, cancelPurchaseOrder,
  receivePurchaseOrder, invoicePurchaseOrder,
  listSalesOrders, createSalesOrder, approveSalesOrder, deliverSalesOrder, invoiceSalesOrder,
  recordInvoicePayment, lookups,
  autoJournal, number, audit,
  // exported for tests
  parseMoney, parseQuantity, lineTotalCents, orderTotal, formatCents, parseLines
};
