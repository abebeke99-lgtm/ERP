const MONEY_PATTERN = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/;
const ZERO_MONEY = "0.00";

function isMoney(value) {
  return value != null && MONEY_PATTERN.test(value.toString());
}

function toMinorUnits(value) {
  const text = value.toString();
  if (!MONEY_PATTERN.test(text)) {
    throw new TypeError("Money values must be non-negative decimals with at most 2 decimal places.");
  }
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

module.exports = { ZERO_MONEY, isMoney, toMinorUnits };
