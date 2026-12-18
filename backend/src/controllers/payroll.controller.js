// Payroll: salary setup, monthly payroll run (Ethiopian tax + pension), and
// approval with an automatic accounting entry.
const { prisma } = require("../config/database");
const { computePayslip } = require("../services/payrollTax");
const { autoJournal, audit } = require("./trade.controller");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fmt = (cents) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;

function toCents(value, field) {
  const text = String(value ?? "");
  if (!/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/.test(text)) throw httpError(400, `${field} must be a non-negative amount with at most 2 decimals.`);
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

function parseDate(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw httpError(400, `${field} must use YYYY-MM-DD format.`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw httpError(400, `${field} is not a valid date.`);
  return date;
}

function handle(fn) {
  return async (req, res, next) => {
    try { await fn(req, res); } catch (error) {
      if (error.code === "P2002") return next(httpError(409, "A record with the same unique value already exists."));
      return next(error);
    }
  };
}

const listSalaries = handle(async (req, res) => {
  const employees = await prisma.employee.findMany({
    where: { employmentStatus: "active" },
    include: { salaryStructure: true, user: { select: { firstName: true, lastName: true, email: true } } },
    orderBy: { employeeNumber: "asc" },
    take: 500
  });
  res.json({ items: employees });
});

const setSalary = handle(async (req, res) => {
  const { employeeId } = req.params;
  if (!UUID.test(employeeId)) throw httpError(400, "Employee ID is invalid.");
  const baseSalary = fmt(toCents(req.body?.baseSalary, "Base salary"));
  const currency = typeof req.body?.currency === "string" && /^[A-Z]{3}$/.test(req.body.currency) ? req.body.currency : "ETB";
  const item = await prisma.$transaction(async (tx) => {
    const saved = await tx.salaryStructure.upsert({
      where: { employeeId },
      create: { employeeId, baseSalary, currency },
      update: { baseSalary, currency, effectiveAt: new Date() }
    });
    await audit(tx, req, "salary_set", "salary_structure", saved.id, { baseSalary, currency });
    return saved;
  });
  res.json({ item });
});

const listRuns = handle(async (req, res) => {
  const where = {};
  if (req.query.periodStart) where.periodStart = parseDate(String(req.query.periodStart), "periodStart");
  if (req.query.periodEnd) where.periodEnd = parseDate(String(req.query.periodEnd), "periodEnd");
  const rows = await prisma.payroll.findMany({
    where,
    include: { employee: { include: { user: { select: { firstName: true, lastName: true } } } }, payslips: true },
    orderBy: [{ periodStart: "desc" }, { createdAt: "desc" }],
    take: 500
  });
  res.json({ items: rows });
});

const createRun = handle(async (req, res) => {
  const periodStart = parseDate(req.body?.periodStart, "periodStart");
  const periodEnd = parseDate(req.body?.periodEnd, "periodEnd");
  if (periodEnd < periodStart) throw httpError(400, "periodEnd must not be before periodStart.");
  const pensionDeductible = process.env.PAYROLL_PENSION_DEDUCTIBLE === "true";
  const result = await prisma.$transaction(async (tx) => {
    const employees = await tx.employee.findMany({
      where: { employmentStatus: "active", salaryStructure: { isNot: null } },
      include: { salaryStructure: true }
    });
    if (employees.length === 0) throw httpError(400, "No active employees have a salary set.");
    const existing = await tx.payroll.findMany({ where: { periodStart, periodEnd }, select: { employeeId: true } });
    const done = new Set(existing.map((row) => row.employeeId));
    let created = 0;
    for (const employee of employees) {
      if (done.has(employee.id)) continue;
      const slip = computePayslip(toCents(String(employee.salaryStructure.baseSalary), "Base salary"), { pensionDeductible });
      const payroll = await tx.payroll.create({
        data: {
          employeeId: employee.id, periodStart, periodEnd,
          grossPay: fmt(slip.gross), deductions: fmt(slip.deductions), netPay: fmt(slip.net),
          status: "draft", createdById: req.user.id
        }
      });
      await tx.payslip.create({
        data: {
          payrollId: payroll.id, employeeId: employee.id,
          details: {
            currency: employee.salaryStructure.currency,
            baseSalary: fmt(slip.gross), incomeTax: fmt(slip.incomeTax),
            pensionEmployee: fmt(slip.pensionEmployee), pensionEmployer: fmt(slip.pensionEmployer),
            pensionDeductibleFromTax: pensionDeductible
          }
        }
      });
      created += 1;
    }
    if (created === 0) throw httpError(409, "Payroll for this period already exists for all employees.");
    await audit(tx, req, "payroll_run", "payroll", null, { periodStart: req.body.periodStart, periodEnd: req.body.periodEnd, created });
    return created;
  });
  res.status(201).json({ created: result });
});

const approveRun = handle(async (req, res) => {
  const periodStart = parseDate(req.body?.periodStart, "periodStart");
  const periodEnd = parseDate(req.body?.periodEnd, "periodEnd");
  const result = await prisma.$transaction(async (tx) => {
    const rows = await tx.payroll.findMany({ where: { periodStart, periodEnd, status: "draft" }, include: { payslips: true } });
    if (rows.length === 0) throw httpError(404, "No draft payroll found for this period.");
    const claimed = await tx.payroll.updateMany({ where: { periodStart, periodEnd, status: "draft" }, data: { status: "approved" } });
    if (claimed.count !== rows.length) throw httpError(409, "Payroll changed while approving; try again.");
    let gross = 0n; let net = 0n; let tax = 0n; let pension = 0n; let employer = 0n;
    for (const row of rows) {
      const d = row.payslips[0]?.details || {};
      gross += toCents(String(row.grossPay), "gross");
      net += toCents(String(row.netPay), "net");
      tax += toCents(d.incomeTax || "0", "tax");
      pension += toCents(d.pensionEmployee || "0", "pension");
      employer += toCents(d.pensionEmployer || "0", "pension");
    }
    const journalPosted = await autoJournal(tx, req, {
      memo: `Payroll ${req.body.periodStart} to ${req.body.periodEnd}`,
      lines: [
        { account: "salaryExpense", debit: gross + employer, credit: 0n },
        { account: "payrollPayable", debit: 0n, credit: net },
        { account: "taxPayable", debit: 0n, credit: tax },
        { account: "pensionPayable", debit: 0n, credit: pension + employer }
      ].filter((line) => line.debit > 0n || line.credit > 0n)
    });
    await audit(tx, req, "payroll_approve", "payroll", null, { periodStart: req.body.periodStart, periodEnd: req.body.periodEnd, employees: rows.length });
    return { employees: rows.length, journalPosted };
  });
  res.json(result);
});

module.exports = { listSalaries, setSalary, listRuns, createRun, approveRun };
