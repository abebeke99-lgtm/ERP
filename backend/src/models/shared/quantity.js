const QUANTITY_PATTERN = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/;
const SIGNED_QUANTITY_PATTERN = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/;

function isQuantity(value) {
  return value != null && QUANTITY_PATTERN.test(value.toString());
}

function isSignedQuantity(value) {
  return value != null
    && SIGNED_QUANTITY_PATTERN.test(value.toString())
    && !/^-?0(?:\.0+)?$/.test(value.toString());
}

function toMicrounits(value) {
  const text = value.toString();
  if (!QUANTITY_PATTERN.test(text)) {
    throw new TypeError("Quantity must be a non-negative decimal with at most 6 decimal places.");
  }
  const [whole, fraction = ""] = text.split(".");
  return BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, "0"));
}

module.exports = { isQuantity, isSignedQuantity, toMicrounits };
