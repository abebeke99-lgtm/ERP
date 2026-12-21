const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
<<<<<<< HEAD
=======
<<<<<<< HEAD
const { MODULES, erpHandler, createJournalEntry } = require("../src/controllers/erp.controller");
const { prisma } = require("../src/config/database");
const app = require("../src/app");
const { moduleRoles, moduleWriteRoles } = require("../src/routes/erp.routes");
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const { MODULES, erpHandler, createJournalEntry, reverseJournalEntry, financialStatement, createFinancialPeriod, closeFinancialPeriod, exportReport } = require("../src/controllers/erp.controller");
const { prisma } = require("../src/config/database");
const app = require("../src/app");
const { moduleRoles, moduleWriteRoles, modulePermissionRoles } = require("../src/routes/erp.routes");
const { seedRoles } = require("../scripts/seedRoles");
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

test("ERP module mappings target existing Prisma delegates", () => {
  for (const [moduleName, config] of Object.entries(MODULES)) {
    assert.ok(prisma[config.model], `${moduleName} maps to missing Prisma delegate ${config.model}`);
  }
});

test("employee dashboard responses contain only employee-authorized summary data", async () => {
  const originalCount = prisma.notification.count;
  prisma.notification.count = async ({ where }) => {
<<<<<<< HEAD
    assert.deepEqual(where, { userId: "employee-user", readAt: null });
=======
<<<<<<< HEAD
    assert.deepEqual(where, { userId: "employee-user", readAt: null });
=======
    assert.deepEqual(where, { userId: "employee-user", isRead: false });
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("ERP report exports include only role-authorized aggregates", async () => {
  const delegates = {
    user: ["count"],
    employee: ["count"],
    customer: ["count"],
    income: ["aggregate"],
    expense: ["aggregate"],
    inventoryItem: ["count"],
    salesOrder: ["count"],
    supplier: ["count"],
    purchaseOrder: ["count"],
    payment: ["aggregate"],
    reportRun: ["create"]
  };
  const originalMethods = new Map();
  const calls = [];
  for (const [delegateName, methodNames] of Object.entries(delegates)) {
    for (const methodName of methodNames) {
      const delegate = prisma[delegateName];
      originalMethods.set(`${delegateName}.${methodName}`, delegate[methodName]);
      delegate[methodName] = async () => {
        calls.push(delegateName);
        if (methodName === "aggregate") return { _sum: { amount: { toString: () => "99.00" } } };
        return delegateName === "reportRun" ? {} : 12;
      };
    }
  }

  async function exportCsv(role) {
    let content;
    await exportReport(
      { params: { format: "csv" }, user: { id: "requester", role: { slug: role } } },
      {
        setHeader() { return this; },
        send(value) { content = value; return this; }
      },
      (error) => { throw error; }
    );
    return content;
  }

  try {
    calls.length = 0;
    const hrReport = await exportCsv("hr_manager");
    assert.match(hrReport, /"Employees","12"/);
    assert.match(hrReport, /"Inventory Items","12"/);
    assert.doesNotMatch(hrReport, /Income|Expenses|Revenue|Users|Customers/);
    assert.deepEqual(new Set(calls), new Set(["employee", "inventoryItem", "reportRun"]));

    calls.length = 0;
    const salesReport = await exportCsv("sales_officer");
    assert.match(salesReport, /"Customers","12"/);
    assert.match(salesReport, /"Sales Orders","12"/);
    assert.match(salesReport, /"Revenue","99.00"/);
    assert.doesNotMatch(salesReport, /Income|Expenses|Users|Employees|Suppliers/);
    assert.deepEqual(new Set(calls), new Set(["customer", "salesOrder", "payment", "reportRun"]));
  } finally {
    for (const [key, method] of originalMethods) {
      const [delegateName, methodName] = key.split(".");
      prisma[delegateName][methodName] = method;
    }
  }
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("chart-of-account cash-flow categories reject unsupported values", async () => {
  let nextError;
  await erpHandler("accounting", "create")(
    {
      body: { code: "1010", name: "Bank", type: "asset", isCashAccount: true, cashFlowCategory: "other" },
      user: { id: "00000000-0000-4000-8000-000000000001" }
    },
    {},
    (error) => { nextError = error; }
  );
  assert.equal(nextError.status, 400);
  assert.match(nextError.message, /cashFlowCategory must be operating/);
});

test("posted account history blocks retroactive account classification changes", async () => {
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    accountFind: prisma.account.findUnique,
    ledgerCount: prisma.generalLedger.count,
    accountUpdate: prisma.account.update
  };
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.account.findUnique = async () => ({ type: "asset", isCashAccount: false });
  prisma.generalLedger.count = async () => 1;
  prisma.account.update = async () => assert.fail("Posted account classifications must not be changed.");
  let nextError;
  try {
    await erpHandler("accounting", "update")(
      {
        params: { id: "00000000-0000-4000-8000-000000000001" },
        body: { type: "liability" },
        user: { id: "00000000-0000-4000-8000-000000000002", role: { slug: "finance_accounting_officer" } }
      },
      {},
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.account.findUnique = originals.accountFind;
    prisma.generalLedger.count = originals.ledgerCount;
    prisma.account.update = originals.accountUpdate;
  }
  assert.equal(nextError.status, 409);
  assert.match(nextError.message, /cannot change after ledger entries have been posted/);
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
  const originalJournalCreate = prisma.journalEntry.create;
  const originalAuditCreate = prisma.auditLog.create;
  let persisted;
  prisma.$transaction = async (callback) => callback(prisma);
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  const originalQueryRaw = prisma.$queryRaw;
  const originalJournalCreate = prisma.journalEntry.create;
  const originalAuditCreate = prisma.auditLog.create;
  const originalPeriodFind = prisma.financialPeriod.findFirst;
  let persisted;
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.financialPeriod.findFirst = async () => null;
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
    prisma.journalEntry.create = originalJournalCreate;
    prisma.auditLog.create = originalAuditCreate;
  }
});

=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    prisma.$queryRaw = originalQueryRaw;
    prisma.journalEntry.create = originalJournalCreate;
    prisma.auditLog.create = originalAuditCreate;
    prisma.financialPeriod.findFirst = originalPeriodFind;
  }
});

test("posted journal reversal creates a balanced inverse entry and preserves the original ledger", async () => {
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    periodFind: prisma.financialPeriod.findFirst,
    entryFind: prisma.journalEntry.findUnique,
    entryFindFirst: prisma.journalEntry.findFirst,
    entryCreate: prisma.journalEntry.create,
    entryUpdate: prisma.journalEntry.update,
    ledgerCreateMany: prisma.generalLedger.createMany,
    auditCreate: prisma.auditLog.create
  };
  const sourceId = "00000000-0000-4000-8000-000000000010";
  const lineOne = "00000000-0000-4000-8000-000000000011";
  const lineTwo = "00000000-0000-4000-8000-000000000012";
  let createdData;
  let ledgerRows;
  let originalStatus;
  const auditRows = [];
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.financialPeriod.findFirst = async () => null;
  prisma.journalEntry.findUnique = async () => ({
    id: sourceId,
    entryNumber: "JE-ORIGINAL",
    entryDate: new Date("2026-01-02T00:00:00Z"),
    memo: "Original posting",
    currency: "USD",
    status: "posted",
    lines: [
      { id: lineOne, accountId: "00000000-0000-4000-8000-000000000013", debit: "50.00", credit: "0.00", memo: "Cash" },
      { id: lineTwo, accountId: "00000000-0000-4000-8000-000000000014", debit: "0.00", credit: "50.00", memo: "Revenue" }
    ]
  });
  prisma.journalEntry.findFirst = async () => null;
  prisma.journalEntry.create = async ({ data }) => {
    createdData = data;
    return {
      id: "00000000-0000-4000-8000-000000000015",
      reversalOf: { id: sourceId, entryNumber: "JE-ORIGINAL" },
      ...data,
      lines: data.lines.create.map((line, index) => ({ id: `00000000-0000-4000-8000-00000000001${6 + index}`, ...line }))
    };
  };
  prisma.generalLedger.createMany = async ({ data }) => {
    ledgerRows = data;
    return { count: data.length };
  };
  prisma.journalEntry.update = async ({ data }) => {
    originalStatus = data.status;
    return { id: sourceId, status: data.status };
  };
  prisma.auditLog.create = async ({ data }) => {
    auditRows.push(data);
    return data;
  };

  let responseStatus;
  let responseBody;
  let nextError;
  try {
    await reverseJournalEntry(
      { params: { id: sourceId }, body: { entryNumber: "JE-REV-001", entryDate: "2026-02-01" }, user: { id: sourceId, role: { slug: "finance_accounting_officer" } } },
      {
        status(status) { responseStatus = status; return this; },
        json(body) { responseBody = body; return this; }
      },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.financialPeriod.findFirst = originals.periodFind;
    prisma.journalEntry.findUnique = originals.entryFind;
    prisma.journalEntry.findFirst = originals.entryFindFirst;
    prisma.journalEntry.create = originals.entryCreate;
    prisma.journalEntry.update = originals.entryUpdate;
    prisma.generalLedger.createMany = originals.ledgerCreateMany;
    prisma.auditLog.create = originals.auditCreate;
  }

  assert.equal(nextError, undefined);
  assert.equal(responseStatus, 201);
  assert.equal(createdData.reversalOfId, sourceId);
  assert.equal(createdData.status, "posted");
  assert.deepEqual(createdData.lines.create.map(({ debit, credit }) => [debit, credit]), [
    ["0.00", "50.00"],
    ["50.00", "0.00"]
  ]);
  assert.equal(ledgerRows.length, 2);
  assert.equal(originalStatus, "reversed");
  assert.equal(responseBody.item.reversalOf.id, sourceId);
  assert.equal(auditRows.length, 2);
});

test("financial statements derive income and expenses from posted ledger entries", async () => {
  const originalGroupBy = prisma.generalLedger.groupBy;
  const originalAccountFindMany = prisma.account.findMany;
  prisma.generalLedger.groupBy = async () => [
    { accountId: "revenue-account", currency: "USD", _sum: { debit: "0.00", credit: "100.00" } },
    { accountId: "expense-account", currency: "USD", _sum: { debit: "25.00", credit: "0.00" } }
  ];
  prisma.account.findMany = async () => [
    { id: "revenue-account", code: "4000", name: "Sales", type: "revenue" },
    { id: "expense-account", code: "5000", name: "Rent", type: "expense" }
  ];

  let responseBody;
  let nextError;
  try {
    await financialStatement(
      { params: { statement: "income-statement" }, query: { startDate: "2026-01-01", endDate: "2026-12-31" } },
      { json(body) { responseBody = body; return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.generalLedger.groupBy = originalGroupBy;
    prisma.account.findMany = originalAccountFindMany;
  }
  assert.equal(nextError, undefined);
  assert.deepEqual(responseBody.totals, [{ currency: "USD", income: "100.00", expenses: "25.00", netIncome: "75.00" }]);
  assert.equal(responseBody.lines.length, 2);
});

test("cash-flow statements use configured cash accounts and counter-account classifications", async () => {
  const originalJournalFindMany = prisma.journalEntry.findMany;
  const originalGroupBy = prisma.generalLedger.groupBy;
  prisma.journalEntry.findMany = async () => [{
    entryNumber: "JE-CASH-1",
    entryDate: new Date("2026-03-01T00:00:00Z"),
    memo: "Customer receipt",
    currency: "USD",
    lines: [
      { debit: "100.00", credit: "0.00", account: { isCashAccount: true, cashFlowCategory: null } },
      { debit: "0.00", credit: "100.00", account: { isCashAccount: false, cashFlowCategory: "operating" } }
    ]
  }];
  prisma.generalLedger.groupBy = async () => [{
    currency: "USD",
    _sum: { debit: "20.00", credit: "0.00" }
  }];

  let responseBody;
  let nextError;
  try {
    await financialStatement(
      { params: { statement: "cash-flow" }, query: { startDate: "2026-01-01", endDate: "2026-12-31" } },
      { json(body) { responseBody = body; return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.journalEntry.findMany = originalJournalFindMany;
    prisma.generalLedger.groupBy = originalGroupBy;
  }
  assert.equal(nextError, undefined);
  assert.deepEqual(responseBody.totals, [{
    currency: "USD",
    openingCash: "20.00",
    inflows: "100.00",
    outflows: "0.00",
    netChange: "100.00",
    closingCash: "120.00"
  }]);
  assert.equal(responseBody.categories[0].category, "operating");
});

test("financial period creation rejects overlapping date ranges", async () => {
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    periodFind: prisma.financialPeriod.findFirst,
    periodCreate: prisma.financialPeriod.create
  };
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.financialPeriod.findFirst = async () => ({ name: "2026 annual close" });
  prisma.financialPeriod.create = async () => assert.fail("Overlapping periods must not be created.");
  let nextError;
  try {
    await createFinancialPeriod(
      {
        body: { name: "Q1 2026", startDate: "2026-01-01", endDate: "2026-03-31" },
        user: { id: "00000000-0000-4000-8000-000000000001" }
      },
      { status() { return this; }, json() { return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.financialPeriod.findFirst = originals.periodFind;
    prisma.financialPeriod.create = originals.periodCreate;
  }
  assert.equal(nextError.status, 409);
  assert.match(nextError.message, /overlaps existing period/);
});

test("financial periods cannot close while draft journal entries remain", async () => {
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    periodFind: prisma.financialPeriod.findUnique,
    journalCount: prisma.journalEntry.count,
    periodUpdate: prisma.financialPeriod.update
  };
  const periodId = "00000000-0000-4000-8000-000000000021";
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.financialPeriod.findUnique = async () => ({
    id: periodId,
    name: "2026 annual close",
    status: "open",
    startDate: new Date("2026-01-01T00:00:00Z"),
    endDate: new Date("2026-12-31T00:00:00Z")
  });
  prisma.journalEntry.count = async () => 1;
  prisma.financialPeriod.update = async () => assert.fail("A period with draft journals must not close.");
  let nextError;
  try {
    await closeFinancialPeriod(
      { params: { id: periodId }, user: { id: periodId, role: { slug: "finance_accounting_officer" } }, get() { return undefined; } },
      { json() { return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.financialPeriod.findUnique = originals.periodFind;
    prisma.journalEntry.count = originals.journalCount;
    prisma.financialPeriod.update = originals.periodUpdate;
  }
  assert.equal(nextError.status, 409);
  assert.match(nextError.message, /Post or void all draft/);
});

test("financial periods close after all journal entries are posted or voided", async () => {
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    periodFind: prisma.financialPeriod.findUnique,
    journalCount: prisma.journalEntry.count,
    periodUpdate: prisma.financialPeriod.update,
    auditCreate: prisma.auditLog.create
  };
  const periodId = "00000000-0000-4000-8000-000000000022";
  let updatedData;
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.financialPeriod.findUnique = async () => ({
    id: periodId,
    name: "2026 annual close",
    status: "open",
    startDate: new Date("2026-01-01T00:00:00Z"),
    endDate: new Date("2026-12-31T00:00:00Z")
  });
  prisma.journalEntry.count = async () => 0;
  prisma.financialPeriod.update = async ({ data }) => {
    updatedData = data;
    return { id: periodId, status: data.status };
  };
  prisma.auditLog.create = async () => ({});
  let responseBody;
  let nextError;
  try {
    await closeFinancialPeriod(
      { params: { id: periodId }, user: { id: periodId, role: { slug: "finance_accounting_officer" } }, get() { return undefined; } },
      { json(body) { responseBody = body; return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.financialPeriod.findUnique = originals.periodFind;
    prisma.journalEntry.count = originals.journalCount;
    prisma.financialPeriod.update = originals.periodUpdate;
    prisma.auditLog.create = originals.auditCreate;
  }
  assert.equal(nextError, undefined);
  assert.equal(updatedData.status, "closed");
  assert.equal(updatedData.closedById, periodId);
  assert.equal(responseBody.item.status, "closed");
});

test("journal entry creation is blocked when its financial period is closed", async () => {
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    periodFind: prisma.financialPeriod.findFirst,
    journalCreate: prisma.journalEntry.create
  };
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.financialPeriod.findFirst = async () => ({ id: "closed-period", name: "2026 closed period" });
  prisma.journalEntry.create = async () => assert.fail("Journal entries must not be added to a closed period.");
  let nextError;
  try {
    await createJournalEntry(
      {
        body: {
          entryNumber: "JE-CLOSED-001",
          entryDate: "2026-06-15",
          memo: "Closed-period test",
          lines: [
            { accountId: "00000000-0000-4000-8000-000000000001", debit: "10.00", credit: "0" },
            { accountId: "00000000-0000-4000-8000-000000000002", debit: "0", credit: "10.00" }
          ]
        },
        user: { id: "00000000-0000-4000-8000-000000000004", role: { slug: "finance_accounting_officer" } }
      },
      { status() { return this; }, json() { return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.financialPeriod.findFirst = originals.periodFind;
    prisma.journalEntry.create = originals.journalCreate;
  }
  assert.equal(nextError.status, 409);
  assert.match(nextError.message, /2026 closed period/);
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
    { user: { role: { slug: "custom_auditor", permissions: [{ resource: "journal_entries", action: "read" }] } } },
=======
<<<<<<< HEAD
    { user: { role: { slug: "auditor" } } },
=======
    { user: { role: { slug: "custom_auditor", permissions: [{ resource: "journal_entries", action: "read" }] } } },
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    {},
    () => { listAuthorized = true; }
  );
  assert.equal(listAuthorized, true);

  let createStatus;
  journalCreate.route.stack[0].handle(
<<<<<<< HEAD
    { user: { role: { slug: "auditor", permissions: [{ resource: "journal_entries", action: "read" }] } } },
=======
<<<<<<< HEAD
    { user: { role: { slug: "auditor" } } },
=======
    { user: { role: { slug: "auditor", permissions: [{ resource: "journal_entries", action: "read" }] } } },
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    { status(code) { createStatus = code; return this; }, json() { return this; } },
    () => assert.fail("Auditors must not be authorized to create journal entries.")
  );
  assert.equal(createStatus, 403);
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

  assert.ok(modulePermissionRoles.journal_entries.read.includes("auditor"));
  assert.equal(modulePermissionRoles.journal_entries.create.includes("auditor"), false);
});

test("ERP module permissions define default database grants for each exposed operation", () => {
  for (const [moduleName, roles] of Object.entries(moduleRoles)) {
    const resource = moduleName.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    assert.deepEqual(modulePermissionRoles[resource].read, roles, `${resource} should have explicit read grants`);
  }
  assert.ok(modulePermissionRoles.customers.create.includes("sales_officer"));
  assert.equal(modulePermissionRoles.stock.create, undefined);
  assert.ok(modulePermissionRoles.reports.export.includes("hr_manager"));
  assert.ok(modulePermissionRoles.general_ledger.read.includes("auditor"));
  assert.ok(modulePermissionRoles.financial_statements.read.includes("finance_accounting_officer"));
  assert.ok(modulePermissionRoles.financial_periods.read.includes("auditor"));
  assert.ok(modulePermissionRoles.financial_periods.create.includes("finance_accounting_officer"));
  assert.ok(modulePermissionRoles.financial_periods.close.includes("administrator"));
});

test("dashboard, audit, and settings grants allow administrators without exposing audit or settings to employees", () => {
  const { stack } = require("../src/routes/erp.routes");
  const expectedRoles = {
    dashboard: ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer", "employee"],
    audit: ["administrator", "auditor"],
    settings: ["administrator"]
  };

  for (const [resource, roles] of Object.entries(expectedRoles)) {
    assert.deepEqual(modulePermissionRoles[resource].read, roles);
    const endpoint = resource === "dashboard" ? "/dashboard/dashboard" : `/${resource}`;
    assert.ok(stack.some((layer) => layer.route?.path === endpoint && layer.route.methods.get), `${endpoint} route exists`);
    const moduleGate = stack.find((layer) => !layer.route && layer.rawPath === `/${resource}`);
    assert.ok(moduleGate, `${resource} read permission gate exists`);
    for (const role of ["administrator", "employee"]) {
      const permissions = roles.includes(role) ? [{ resource, action: "read" }] : [];
      let nextCalled = false;
      let status;
      moduleGate.handle(
        { user: { role: { slug: role, permissions } } },
        { status(code) { status = code; return this; }, json() { return this; } },
        () => { nextCalled = true; }
      );
      assert.equal(nextCalled, roles.includes(role), `${role} ${resource}:read grant`);
      assert.equal(status, roles.includes(role) ? undefined : 403, `${role} ${resource}:read status`);
    }
  }
});

test("role seeding applies administrator and employee grants for dashboard, audit, and settings", async () => {
  const roleSlugs = ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer", "employee"];
  const permissionIds = new Map(
    Object.entries(modulePermissionRoles).flatMap(([resource, permissions]) =>
      Object.keys(permissions).map((action) => [`${resource}:${action}`, `permission-${resource}-${action}`])
    )
  );
  const permissionById = new Map([...permissionIds].map(([key, id]) => [id, key]));
  const assignmentBatches = [];
  const tx = {
    role: {
      async upsert() {},
      async findMany({ where }) {
        return where.slug.in.map((slug) => ({ id: `role-${slug}`, slug }));
      }
    },
    permission: {
      async createMany() {},
      async findMany() {
        return [...permissionIds].map(([key, id]) => {
          const [resource, action] = key.split(":");
          return { id, resource, action };
        });
      },
      async upsert({ where }) {
        const key = `${where.resource_action.resource}:${where.resource_action.action}`;
        return { id: permissionIds.get(key) || `permission-${key}` };
      }
    },
    rolePermission: {
      async createMany({ data }) { assignmentBatches.push(data); }
    }
  };
  await seedRoles({ $transaction: async (callback) => callback(tx) });

  const systemAssignments = assignmentBatches[0].map(({ roleId, permissionId }) => ({
    role: roleId.slice("role-".length),
    permission: permissionById.get(permissionId)
  }));
  for (const [resource, allowedRoles] of Object.entries({
    dashboard: ["administrator", "finance_accounting_officer", "auditor", "hr_manager", "store_keeper", "procurement_officer", "sales_officer", "employee"],
    audit: ["administrator", "auditor"],
    settings: ["administrator"]
  })) {
    for (const role of roleSlugs) {
      assert.equal(
        systemAssignments.some((assignment) => assignment.role === role && assignment.permission === `${resource}:read`),
        allowedRoles.includes(role),
        `${role} ${resource}:read seeded grant`
      );
    }
  }
});

test("ERP module routes authorize custom roles using database permissions", () => {
  const { stack } = require("../src/routes/erp.routes");
  const dashboardIndex = stack.findIndex((layer) => layer.route?.path === "/customers/dashboard");
  const moduleGate = stack[dashboardIndex - 1];
  assert.ok(dashboardIndex > 0);

  let allowed = false;
  moduleGate.handle(
    { user: { role: { slug: "custom_sales", permissions: [{ resource: "customers", action: "read" }] } } },
    {},
    () => { allowed = true; }
  );
  assert.equal(allowed, true);

  let responseStatus;
  moduleGate.handle(
    { user: { role: { slug: "administrator", permissions: [] } } },
    { status(code) { responseStatus = code; return this; }, json() { return this; } },
    () => assert.fail("A role without customers:read must be denied.")
  );
  assert.equal(responseStatus, 403);
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    for (const endpoint of [
      "/api/erp/accounting/ledger",
      "/api/erp/accounting/trial-balance",
      "/api/erp/accounting/statements/balance-sheet"
    ]) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}${endpoint}`);
      assert.equal(response.status, 401, `${endpoint} must require authentication`);
    }
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
