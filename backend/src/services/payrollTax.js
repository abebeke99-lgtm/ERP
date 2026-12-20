// Ethiopian payroll statutory calculations. Amounts are integer cents (BigInt).
//
// Employment income tax brackets: Federal Income Tax Amendment Proclamation
// No. 1395/2025 (monthly, in ETB). Pension: 7% employee / 11% employer
// (Proclamation 1268/2022 for private organisations).
// These rules change; confirm with the Ministry of Revenues before relying on
// the output, and edit the constants below when the law changes.
const BRACKETS = [
  { upTo: 200000n, permille: 0n },     // 0 - 2,000
  { upTo: 400000n, permille: 150n },   // 2,001 - 4,000   15%
  { upTo: 700000n, permille: 200n },   // 4,001 - 7,000   20%
  { upTo: 1000000n, permille: 250n },  // 7,001 - 10,000  25%
  { upTo: 1400000n, permille: 300n },  // 10,001 - 14,000 30%
  { upTo: null, permille: 350n }       // over 14,000     35%
];

const PENSION_EMPLOYEE_PERMILLE = 70n;
const PENSION_EMPLOYER_PERMILLE = 110n;

const roundDiv = (numerator, denominator) => (numerator + denominator / 2n) / denominator;

function incomeTaxCents(taxableCents) {
  let tax = 0n;
  let lower = 0n;
  for (const band of BRACKETS) {
    if (taxableCents <= lower) break;
    const upper = band.upTo === null || taxableCents < band.upTo ? taxableCents : band.upTo;
    tax += roundDiv((upper - lower) * band.permille, 1000n);
    if (band.upTo === null) break;
    lower = band.upTo;
  }
  return tax;
}

// pensionDeductible: whether the employee pension reduces taxable income.
// Sources disagree; the default (false) taxes the full gross salary.
function computePayslip(grossCents, { pensionDeductible = false } = {}) {
  const pensionEmployee = roundDiv(grossCents * PENSION_EMPLOYEE_PERMILLE, 1000n);
  const pensionEmployer = roundDiv(grossCents * PENSION_EMPLOYER_PERMILLE, 1000n);
  const taxable = pensionDeductible ? grossCents - pensionEmployee : grossCents;
  const incomeTax = incomeTaxCents(taxable);
  const deductions = incomeTax + pensionEmployee;
  return { gross: grossCents, incomeTax, pensionEmployee, pensionEmployer, deductions, net: grossCents - deductions };
}

module.exports = { BRACKETS, incomeTaxCents, computePayslip };
