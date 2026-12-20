const test = require("node:test");
const assert = require("node:assert/strict");
const { incomeTaxCents, computePayslip } = require("../src/services/payrollTax");

test("income tax follows the 2025 brackets", () => {
  assert.equal(incomeTaxCents(200000n), 0n);       // 2,000 -> 0
  assert.equal(incomeTaxCents(400000n), 30000n);   // 4,000 -> 300
  assert.equal(incomeTaxCents(700000n), 90000n);   // 7,000 -> 900
  assert.equal(incomeTaxCents(1000000n), 165000n); // 10,000 -> 1,650
  assert.equal(incomeTaxCents(1400000n), 285000n); // 14,000 -> 2,850
  assert.equal(incomeTaxCents(2000000n), 495000n); // 20,000 -> 4,950
});

test("matches the deduction-formula form (rate x income - fee)", () => {
  // 5,000 ETB at 20% with a 500 ETB deduction = 500
  assert.equal(incomeTaxCents(500000n), 50000n);
});

test("payslip splits pension and tax", () => {
  const slip = computePayslip(1000000n); // 10,000
  assert.equal(slip.pensionEmployee, 70000n);
  assert.equal(slip.pensionEmployer, 110000n);
  assert.equal(slip.incomeTax, 165000n);
  assert.equal(slip.net, 1000000n - 70000n - 165000n);
});

test("pension can optionally reduce taxable income", () => {
  const a = computePayslip(1000000n);
  const b = computePayslip(1000000n, { pensionDeductible: true });
  assert.ok(b.incomeTax < a.incomeTax);
});
