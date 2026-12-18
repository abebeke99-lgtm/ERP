const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const app = require("../src/app");
const stockRoutes = require("../src/routes/stock.routes");
const { modulePermissionRoles } = require("../src/routes/erp.routes");
const { applyStockMovement, createAdjustment, postReceipt } = require("../src/controllers/stock.controller");

const userId = "00000000-0000-4000-8000-000000000001";
const itemId = "00000000-0000-4000-8000-000000000002";
const warehouseId = "00000000-0000-4000-8000-000000000003";

test("stock movements reject insufficient quantities before recording a movement", async () => {
  let movementCreated = false;
  let stockPredicate;
  const tx = {
    $queryRaw: async () => [],
    stock: {
      updateMany: async ({ where }) => {
        stockPredicate = where;
        return { count: 0 };
      }
    },
    stockMovement: {
      create: async () => {
        movementCreated = true;
      }
    }
  };

  await assert.rejects(
    applyStockMovement(tx, { user: { id: userId } }, {
      itemId,
      warehouseId,
      quantity: -2500000n,
      sourceType: "goods_issue",
      sourceId: userId,
      idempotencyKey: "issue:test:item"
    }),
    (error) => error.status === 409
  );
  assert.deepEqual(stockPredicate, {
    itemId,
    warehouseId,
    quantity: { gte: "2.5" }
  });
  assert.equal(movementCreated, false);
});

test("stock adjustments persist signed movements and an audit record transactionally", async () => {
  const { prisma } = require("../src/config/database");
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    adjustmentCreate: prisma.stockAdjustment.create,
    adjustmentFind: prisma.stockAdjustment.findUnique,
    stockUpsert: prisma.stock.upsert,
    stockUpdateMany: prisma.stock.updateMany,
    stockAggregate: prisma.stock.aggregate,
    itemFind: prisma.inventoryItem.findUnique,
    alertFind: prisma.stockAlert.findFirst,
    movementCreate: prisma.stockMovement.create,
    auditCreate: prisma.auditLog.create
  };
  let movement;
  let adjustment;
  let audit;
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async () => [];
  prisma.stockAdjustment.create = async ({ data }) => {
    adjustment = data;
    return { id: itemId, ...data };
  };
  prisma.stockAdjustment.findUnique = async ({ where }) => ({ id: where.id, ...adjustment });
  prisma.stock.upsert = async () => ({});
  prisma.stock.updateMany = async () => ({ count: 1 });
  prisma.stock.aggregate = async () => ({ _sum: { quantity: "3" } });
  prisma.inventoryItem.findUnique = async () => ({ reorderLevel: "0" });
  prisma.stockAlert.findFirst = async () => null;
  prisma.stockMovement.create = async ({ data }) => {
    movement = data;
    return data;
  };
  prisma.auditLog.create = async ({ data }) => {
    audit = data;
    return data;
  };

  let responseStatus;
  let responseBody;
  let nextError;
  try {
    await createAdjustment(
      {
        body: { itemId, warehouseId, quantity: "-1.25", reason: "Cycle count correction" },
        user: { id: userId, role: { slug: "store_keeper" } },
        get: (name) => name === "idempotency-key" ? "cycle-count-2026-01" : undefined
      },
      {
        status(status) { responseStatus = status; return this; },
        json(body) { responseBody = body; return this; }
      },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.stockAdjustment.create = originals.adjustmentCreate;
    prisma.stockAdjustment.findUnique = originals.adjustmentFind;
    prisma.stock.upsert = originals.stockUpsert;
    prisma.stock.updateMany = originals.stockUpdateMany;
    prisma.stock.aggregate = originals.stockAggregate;
    prisma.inventoryItem.findUnique = originals.itemFind;
    prisma.stockAlert.findFirst = originals.alertFind;
    prisma.stockMovement.create = originals.movementCreate;
    prisma.auditLog.create = originals.auditCreate;
  }

  assert.equal(nextError, undefined);
  assert.equal(responseStatus, 201);
  assert.equal(responseBody.item.reason, "Cycle count correction");
  assert.equal(adjustment.quantity, "-1.25");
  assert.equal(movement.quantityDelta, "-1.25");
  assert.equal(movement.idempotencyKey, "adjustment:cycle-count-2026-01");
  assert.equal(audit.action, "inventory.adjustment_create");
  assert.equal(audit.actorId, userId);
});

test("purchase-order receipt posting rejects over-receipt before changing stock", async () => {
  const { prisma } = require("../src/config/database");
  const originals = {
    transaction: prisma.$transaction,
    queryRaw: prisma.$queryRaw,
    receiptUpdateMany: prisma.goodsReceiving.updateMany,
    receiptFind: prisma.goodsReceiving.findUnique,
    orderFind: prisma.purchaseOrder.findUnique,
    stockUpsert: prisma.stock.upsert,
    movementCreate: prisma.stockMovement.create
  };
  let lockQuery = "";
  let movementCreated = false;
  prisma.$transaction = async (callback) => callback(prisma);
  prisma.$queryRaw = async (strings) => {
    lockQuery = strings.join(" ");
    return [];
  };
  prisma.goodsReceiving.updateMany = async () => ({ count: 1 });
  prisma.goodsReceiving.findUnique = async () => ({
    id: userId,
    supplierId: itemId,
    purchaseOrderId: warehouseId,
    warehouseId,
    items: [{ itemId, quantity: "2" }]
  });
  prisma.purchaseOrder.findUnique = async () => ({
    supplierId: itemId,
    items: [{ itemId, quantity: "5" }],
    receipts: [{ items: [{ itemId, quantity: "4" }] }]
  });
  prisma.stock.upsert = async () => {
    throw new Error("Over-receipt must be rejected before stock changes.");
  };
  prisma.stockMovement.create = async () => {
    movementCreated = true;
  };

  let nextError;
  try {
    await postReceipt(
      { params: { id: userId }, user: { id: userId, role: { slug: "store_keeper" } } },
      { json() { return this; } },
      (error) => { nextError = error; }
    );
  } finally {
    prisma.$transaction = originals.transaction;
    prisma.$queryRaw = originals.queryRaw;
    prisma.goodsReceiving.updateMany = originals.receiptUpdateMany;
    prisma.goodsReceiving.findUnique = originals.receiptFind;
    prisma.purchaseOrder.findUnique = originals.orderFind;
    prisma.stock.upsert = originals.stockUpsert;
    prisma.stockMovement.create = originals.movementCreate;
  }

  assert.equal(nextError.status, 409);
  assert.match(nextError.message, /exceed the remaining purchase order quantity/);
  assert.match(lockQuery, /FOR UPDATE/);
  assert.equal(movementCreated, false);
});

test("stock workflow endpoints are guarded by resource-action database permissions", () => {
  const postTransfer = stockRoutes.stack.find(
    (layer) => layer.route?.path === "/transfers/:id/post"
  );
  assert.ok(postTransfer);
  assert.ok(modulePermissionRoles.stock_transfers.approve.includes("store_keeper"));

  let allowed = false;
  postTransfer.route.stack[0].handle(
    {
      user: {
        role: {
          slug: "custom_inventory_manager",
          permissions: [{ resource: "stock_transfers", action: "approve" }]
        }
      }
    },
    {},
    () => { allowed = true; }
  );
  assert.equal(allowed, true);

  let responseStatus;
  postTransfer.route.stack[0].handle(
    { user: { role: { slug: "custom_reader", permissions: [] } } },
    { status(code) { responseStatus = code; return this; }, json() { return this; } },
    () => assert.fail("A role without transfer approval must be denied.")
  );
  assert.equal(responseStatus, 403);

  const createReturn = stockRoutes.stack.find(
    (layer) => layer.route?.path === "/returns" && layer.route.methods.post
  );
  assert.ok(createReturn);
  let customerReturnAllowed = false;
  createReturn.route.stack[0].handle(
    {
      body: { returnType: "customer" },
      user: { role: { permissions: [{ resource: "customer_returns", action: "create" }] } }
    },
    {},
    () => { customerReturnAllowed = true; }
  );
  assert.equal(customerReturnAllowed, true);

  let supplierReturnStatus;
  createReturn.route.stack[0].handle(
    {
      body: { returnType: "supplier" },
      user: { role: { permissions: [{ resource: "customer_returns", action: "create" }] } }
    },
    { status(code) { supplierReturnStatus = code; return this; }, json() { return this; } },
    () => assert.fail("Customer return permission must not authorize supplier returns.")
  );
  assert.equal(supplierReturnStatus, 403);
});

test("stock workflow API requires authentication", async () => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    for (const endpoint of ["/api/stock/receipts", "/api/stock/transfers", "/api/stock/valuation"]) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}${endpoint}`);
      assert.equal(response.status, 401, `${endpoint} must require authentication`);
    }
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
