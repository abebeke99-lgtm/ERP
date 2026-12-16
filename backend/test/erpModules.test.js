const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { MODULES, erpHandler, createJournalEntry } = require("../src/controllers/erp.controller");
const { prisma } = require("../src/config/database");
const app = require("../src/app");
const { moduleRoles, moduleWriteRoles } = require("../src/routes/erp.routes");

test("ERP module mappings target existing Prisma delegates", () => {
  for (const [moduleName, config] of Object.entries(MODULES)) {
    assert.ok(prisma[config.model], `${moduleName} maps to missing Prisma delegate ${config.model}`);
  }
});

test("employee dashboard responses contain only employee-authorized summary data", async () => {
  const originalCount = prisma.notification.count;
  prisma.notification.count = async ({ where }) => {
    assert.deepEqual(where, { userId: "employee-user", readAt: null });
    return 3;
  };

  let responseBody;
  let nextError;
  try {
    await erpHandler("dashboard", "dashboard")(
      { user: { id: "employee-user", role: { slug: "employee" } } },
      { json(body) { responseBody = body; return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.notification.count = originalCount;
  }

  assert.equal(nextError, undefined);
  assert.deepEqual(responseBody.cards, { notifications: 3 });
  assert.equal(responseBody.finance, null);
  assert.equal(responseBody.recentActivity, null);
  assert.equal(responseBody.lowStock, null);
  assert.equal(responseBody.recentTransactions, null);
  assert.equal(responseBody.salesTrend, null);
});

test("ERP create handlers reject missing required fields before database access", async () => {
  let responseStatus;
  let responseBody;
  let nextError;
  const handler = erpHandler("customers", "create");

  await handler(
    { body: {}, user: { id: "00000000-0000-4000-8000-000000000001" } },
    {
      status(status) {
        responseStatus = status;
        return this;
      },
      json(body) {
        responseBody = body;
        return this;
      }
    },
    (error) => { nextError = error; }
  );

  assert.equal(responseStatus, undefined);
  assert.equal(responseBody, undefined);
  assert.equal(nextError.status, 400);
  assert.match(nextError.message, /name is required/);
});

test("ERP handlers reject malformed dates, IDs, money, and email before persistence", async () => {
  const invalidRecords = [
    ["invoices", { invoiceNumber: "INV-001", customerId: "invalid-id", total: "12.00" }, /customerId must be a valid record ID/],
    ["invoices", { invoiceNumber: "INV-001", customerId: "00000000-0000-4000-8000-000000000001", total: "NaN" }, /total must be a non-negative decimal/],
    ["invoices", { invoiceNumber: "INV-001", customerId: "00000000-0000-4000-8000-000000000001", total: "12.00", dueAt: "not-a-date" }, /dueAt must be a valid date/],
    ["customers", { name: "Example Customer", email: "not-an-email" }, /email must be a valid email address/]
  ];

  for (const [moduleName, body, expectedMessage] of invalidRecords) {
    let nextError;
    await erpHandler(moduleName, "create")(
      { body, user: { id: "00000000-0000-4000-8000-000000000001" } },
      {},
      (error) => { nextError = error; }
    );
    assert.equal(nextError.status, 400);
    assert.match(nextError.message, expectedMessage);
  }
});

test("ERP customer create persists the validated record and a transactional audit entry", async () => {
  const originalTransaction = prisma.$transaction;
  const originalCustomerCreate = prisma.customer.create;
  const originalAuditCreate = prisma.auditLog.create;
  const created = [];
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.customer.create = async ({ data }) => {
    const item = { id: "00000000-0000-4000-8000-000000000002", ...data };
    created.push(item);
    return item;
  };
  prisma.auditLog.create = async ({ data }) => {
    created.push({ audit: data });
    return data;
  };

  let responseStatus;
  let responseBody;
  let nextError;
  try {
    await erpHandler("customers", "create")(
      {
        body: { name: "Example Customer", email: "customer@example.test" },
        user: { id: "00000000-0000-4000-8000-000000000001", role: { slug: "sales_officer" } },
        get: () => undefined
      },
      {
        status(status) {
          responseStatus = status;
          return this;
        },
        json(body) {
          responseBody = body;
          return this;
        }
      },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originalTransaction;
    prisma.customer.create = originalCustomerCreate;
    prisma.auditLog.create = originalAuditCreate;
  }

  assert.equal(nextError, undefined);
  assert.equal(responseStatus, 201);
  assert.equal(responseBody.item.name, "Example Customer");
  assert.equal(created.length, 2);
  assert.equal(created[1].audit.action, "erp.create");
  assert.equal(created[1].audit.actorId, "00000000-0000-4000-8000-000000000001");
});

test("journal entries balance exact cents and reject zero-value lines", async () => {
  const originalTransaction = prisma.$transaction;
  const originalJournalCreate = prisma.journalEntry.create;
  const originalAuditCreate = prisma.auditLog.create;
  let persisted;
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.journalEntry.create = async ({ data }) => {
    persisted = data;
    return { id: "00000000-0000-4000-8000-000000000003", ...data };
  };
  prisma.auditLog.create = async () => ({});

  const validRequest = {
    body: {
      entryNumber: "JE-001",
      entryDate: "2026-01-15",
      memo: "Balanced entry",
      lines: [
        { accountId: "00000000-0000-4000-8000-000000000001", debit: "0.10", credit: "0" },
        { accountId: "00000000-0000-4000-8000-000000000002", debit: "0.20", credit: "0" },
        { accountId: "00000000-0000-4000-8000-000000000003", debit: "0", credit: "0.30" }
      ]
    },
    user: { id: "00000000-0000-4000-8000-000000000004", role: { slug: "finance_accounting_officer" } }
  };

  try {
    let responseStatus;
    let responseBody;
    let nextError;
    await createJournalEntry(validRequest, {
      status(status) { responseStatus = status; return this; },
      json(body) { responseBody = body; return this; }
    }, (error) => { nextError = error; });
    assert.equal(nextError, undefined);
    assert.equal(responseStatus, 201);
    assert.equal(responseBody.item.lines.create[0].debit, "0.10");
    assert.equal(responseBody.item.lines.create[2].credit, "0.30");
    assert.equal(persisted.lines.create[2].credit, "0.30");

    nextError = undefined;
    await createJournalEntry({
      ...validRequest,
      body: { ...validRequest.body, lines: [{ accountId: "00000000-0000-4000-8000-000000000001", debit: "0", credit: "0" }, validRequest.body.lines[2]] }
    }, {}, (error) => { nextError = error; });
    assert.equal(nextError.status, 400);
    assert.match(nextError.message, /positive debit or a positive credit/);
  } finally {
    prisma.$transaction = originalTransaction;
    prisma.journalEntry.create = originalJournalCreate;
    prisma.auditLog.create = originalAuditCreate;
  }
});

test("payment, stock, and audit modules are protected from unsafe generic writes", async () => {
  for (const [moduleName, operation] of [
    ["payments", "update"],
    ["payments", "delete"],
    ["stock", "create"],
    ["audit", "delete"]
  ]) {
    let nextError;
    await erpHandler(moduleName, operation)(
      { body: {}, params: {}, user: { id: "00000000-0000-4000-8000-000000000001" } },
      {},
      (error) => { nextError = error; }
    );
    assert.equal(nextError.status, 403, `${moduleName} ${operation} must be blocked`);
  }
});

test("sensitive read-only roles cannot write invoices or supplier invoices", () => {
  assert.equal(moduleWriteRoles.invoices.includes("auditor"), false);
  assert.equal(moduleWriteRoles.supplierInvoices.includes("auditor"), false);
  assert.equal(moduleWriteRoles.purchaseRequests.includes("employee"), false);
});

test("auditors can read assigned finance, HR, procurement, and sales modules but cannot write", () => {
  for (const moduleName of ["finance", "expenses", "attendance", "purchaseRequests", "purchases", "sales"]) {
    assert.ok(moduleRoles[moduleName].includes("auditor"), `${moduleName} should be available to auditors`);
    assert.equal(moduleWriteRoles[moduleName]?.includes("auditor") || false, false, `${moduleName} must remain read-only for auditors`);
  }
});

test("journal entry reads are authorized for auditors while write actions remain restricted", () => {
  const { stack } = require("../src/routes/erp.routes");
  const journalList = stack.find((layer) => layer.route?.path === "/accounting/journals" && layer.route.methods.get);
  const journalCreate = stack.find((layer) => layer.route?.path === "/accounting/journals" && layer.route.methods.post);
  const journalPost = stack.find((layer) => layer.route?.path === "/accounting/journals/:id/post");
  assert.ok(journalList);
  assert.ok(journalCreate);
  assert.ok(journalPost);

  let listAuthorized = false;
  journalList.route.stack[0].handle(
    { user: { role: { slug: "auditor" } } },
    {},
    () => { listAuthorized = true; }
  );
  assert.equal(listAuthorized, true);

  let createStatus;
  journalCreate.route.stack[0].handle(
    { user: { role: { slug: "auditor" } } },
    { status(code) { createStatus = code; return this; }, json() { return this; } },
    () => assert.fail("Auditors must not be authorized to create journal entries.")
  );
  assert.equal(createStatus, 403);
});

test("employee-owned HR queries constrain results to the signed-in employee", async () => {
  const originalFindMany = prisma.attendance.findMany;
  const originalCount = prisma.attendance.count;
  let where;
  prisma.attendance.findMany = async (args) => {
    where = args.where;
    return [];
  };
  prisma.attendance.count = async () => 0;
  try {
    let responseBody;
    await erpHandler("attendance", "list")(
      { query: {}, user: { id: "00000000-0000-4000-8000-000000000001", role: { slug: "employee" } } },
      { json(body) { responseBody = body; return this; } },
      (error) => { throw error; }
    );
    assert.deepEqual(where.employee, { userId: "00000000-0000-4000-8000-000000000001" });
    assert.equal(responseBody.pagination.total, 0);
  } finally {
    prisma.attendance.findMany = originalFindMany;
    prisma.attendance.count = originalCount;
  }
});

test("notification ownership and transaction creator fields are server-controlled", () => {
  assert.equal(MODULES.notifications.fields.includes("userId"), false);
  assert.equal(MODULES.purchases.fields.includes("createdById"), false);
  assert.equal(MODULES.sales.fields.includes("createdById"), false);
  assert.equal(MODULES.invoices.fields.includes("createdById"), false);
  assert.equal(MODULES.payments.fields.includes("recordedById"), false);
});

test("employee purchase requests are created as drafts with their owner set by the server", async () => {
  const originalTransaction = prisma.$transaction;
  const originalCreate = prisma.purchaseRequest.create;
  const originalAuditCreate = prisma.auditLog.create;
  let created;
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.purchaseRequest.create = async ({ data }) => {
    created = data;
    return { id: "00000000-0000-4000-8000-000000000003", ...data };
  };
  prisma.auditLog.create = async ({ data }) => data;
  try {
    await erpHandler("purchaseRequests", "create")(
      {
        body: { requestNumber: "REQ-1", status: "approved" },
        user: { id: "00000000-0000-4000-8000-000000000001", role: { slug: "employee" } },
        get: () => undefined
      },
      { status() { return this; }, json() { return this; } },
      (error) => { throw error; }
    );
  } finally {
    prisma.$transaction = originalTransaction;
    prisma.purchaseRequest.create = originalCreate;
    prisma.auditLog.create = originalAuditCreate;
  }
  assert.equal(created.createdById, "00000000-0000-4000-8000-000000000001");
  assert.equal(created.status, "draft");
});

test("new ERP module read endpoints require authentication", async () => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    for (const moduleName of ["budgets", "cashflow", "expenses", "receivables", "payables", "employeeDocuments", "attendance", "leaveBalances", "salaryStructures", "payroll", "payslips", "products", "stock", "stockMovements", "stockAdjustments", "stockAlerts", "warehouses", "suppliers", "purchaseRequests", "purchases", "quotations", "goodsReceiving", "goodsIssues", "sales", "deliveries", "salesQuotations", "invoices", "supplierInvoices", "payments"]) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}/api/erp/${moduleName}`);
      assert.equal(response.status, 401, `${moduleName} must require authentication`);
    }
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
