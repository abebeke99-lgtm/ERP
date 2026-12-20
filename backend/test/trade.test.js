const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

// Pure-function tests: stub the database module so no Prisma client is needed.
const databasePath = require.resolve("../src/config/database");
require.cache[databasePath] = { id: databasePath, filename: databasePath, loaded: true, exports: { prisma: {} } };
const trade = require(path.resolve(__dirname, "../src/controllers/trade.controller"));

test("money and quantity parsing is exact", () => {
  assert.equal(trade.parseMoney("12.5", "x"), 1250n);
  assert.equal(trade.formatCents(1250n), "12.50");
  assert.throws(() => trade.parseMoney("1.234", "x"));
  assert.throws(() => trade.parseMoney("-1", "x"));
  assert.equal(trade.parseQuantity("2.5"), 2500000n);
  assert.throws(() => trade.parseQuantity("0"));
});

test("order totals sum line totals in cents", () => {
  const items = [
    { quantity: "2", unitPrice: "10.00" },
    { quantity: "1.5", unitPrice: "3.33" }
  ];
  assert.equal(trade.formatCents(trade.orderTotal(items)), "25.00");
});

test("order lines are validated", () => {
  assert.throws(() => trade.parseLines([]));
  assert.throws(() => trade.parseLines([{ description: "", quantity: "1", unitPrice: "1" }]));
  const ok = trade.parseLines([{ description: "Pen", quantity: "3", unitPrice: "1.20" }]);
  assert.equal(ok.length, 1);
});
