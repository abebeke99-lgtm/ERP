const { prisma } = require("../config/database");
const { isQuantity, isSignedQuantity, toMicrounits } = require("../models/shared/quantity");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validId(value) {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function objectBody(body, allowedFields) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw httpError(400, "A JSON request body is required.");
  }
  const unsupported = Object.keys(body).find((field) => !allowedFields.includes(field));
  if (unsupported) throw httpError(400, `Unsupported field: ${unsupported}.`);
  return body;
}

function requiredText(value, field, maximum) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw httpError(400, `${field} is required and must be at most ${maximum} characters.`);
  }
  return value.trim();
}

function requiredId(value, field) {
  if (!validId(value)) throw httpError(400, `${field} must be a valid record ID.`);
  return value;
}

function formatMicrounits(value) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const whole = absolute / 1000000n;
  const fraction = String(absolute % 1000000n).padStart(6, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

function toSignedMicrounits(value) {
  const text = String(value);
  return text.startsWith("-")
    ? -toMicrounits(text.slice(1))
    : toMicrounits(text);
}

function parseItems(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 500) {
    throw httpError(400, "At least one and no more than 500 stock items are required.");
  }
  return value.map((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)
      || Object.keys(entry).some((field) => !["itemId", "quantity"].includes(field))) {
      throw httpError(400, "Each stock line must contain only an itemId and quantity.");
    }
    const itemId = requiredId(entry.itemId, "Item ID");
    if (!isQuantity(entry.quantity) || toMicrounits(entry.quantity) === 0n) {
      throw httpError(400, "Stock quantities must be positive decimals with at most 6 decimal places.");
    }
    const quantity = toMicrounits(entry.quantity);
    return { itemId, quantity, quantityText: formatMicrounits(quantity) };
  });
}

function groupItems(items) {
  const grouped = new Map();
  for (const item of items) {
    grouped.set(item.itemId, (grouped.get(item.itemId) || 0n) + item.quantity);
  }
  return [...grouped]
    .map(([itemId, quantity]) => ({ itemId, quantity }))
    .sort((left, right) => left.itemId.localeCompare(right.itemId));
}

function positiveInteger(value, fallback, maximum) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(String(value))) throw httpError(400, "Pagination values must be positive integers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw httpError(400, "Pagination values must be positive integers.");
  }
  return Math.min(parsed, maximum);
}

function nestedContains(path, search) {
  const condition = { contains: search, mode: "insensitive" };
  return path.split(".").reverse().reduce((nested, field) => ({ [field]: nested }), condition);
}

function listOptions(req, {
  supportsWarehouse = true,
  supportsStatus = true,
  searchFields = []
} = {}) {
  const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
  const limit = positiveInteger(req.query.limit, 20, 100);
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  if (search.length > 100) throw httpError(400, "Search text must be at most 100 characters.");
  const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
  if (status.length > 20) throw httpError(400, "Status filter is too long.");
  const warehouseId = req.query.warehouseId === undefined
    ? null
    : requiredId(String(req.query.warehouseId), "Warehouse ID");
  const where = {};
  if (supportsStatus && status) where.status = status;
  if (supportsWarehouse && warehouseId) where.warehouseId = warehouseId;
  if (search && searchFields.length) where.OR = searchFields.map((field) => nestedContains(field, search));
  return { page, limit, skip: (page - 1) * limit, search, warehouseId, where };
}

function respondError(error, next) {
  if (error?.code === "P2002") return next(httpError(409, "A transaction with this reference or idempotency key already exists."));
  if (error?.code === "P2003") return next(httpError(400, "A referenced inventory record does not exist."));
  if (error?.code === "P2025") return next(httpError(404, "Inventory record not found."));
  return next(error);
}

async function writeAudit(tx, req, action, resource, resourceId) {
  await tx.auditLog.create({
    data: {
      actorId: req.user.id,
      actorRole: req.user.role?.slug || null,
      action: `inventory.${action}`,
      resource,
      resourceId,
      requestId: typeof req.get("x-request-id") === "string" ? req.get("x-request-id").slice(0, 100) : null
    }
  });
}

async function refreshLowStockAlert(tx, itemId) {
  const [item, stock] = await Promise.all([
    tx.inventoryItem.findUnique({ where: { id: itemId }, select: { reorderLevel: true } }),
    tx.stock.aggregate({ where: { itemId }, _sum: { quantity: true } })
  ]);
  if (!item) return;
  const current = stock._sum.quantity?.toString() || "0";
  const reorderLevel = item.reorderLevel.toString();
  const isLow = toMicrounits(current) <= toMicrounits(reorderLevel) && toMicrounits(reorderLevel) > 0n;
  const openAlert = await tx.stockAlert.findFirst({ where: { itemId, status: "open" } });
  if (isLow) {
    if (openAlert) {
      await tx.stockAlert.update({
        where: { id: openAlert.id },
        data: { currentQty: current, reorderLevel }
      });
    } else {
      await tx.stockAlert.create({ data: { itemId, currentQty: current, reorderLevel } });
    }
  } else if (openAlert) {
    await tx.stockAlert.updateMany({
      where: { itemId, status: "open" },
      data: { status: "resolved", resolvedAt: new Date(), currentQty: current, reorderLevel }
    });
  }
}

async function applyStockMovement(tx, req, movement) {
  const { itemId, warehouseId, quantity, sourceType, sourceId, idempotencyKey } = movement;
  const quantityText = formatMicrounits(quantity);
  await tx.$queryRaw`SELECT "id" FROM "InventoryItem" WHERE "id" = ${itemId}::uuid FOR UPDATE`;
  if (quantity > 0n) {
    await tx.stock.upsert({
      where: { itemId_warehouseId: { itemId, warehouseId } },
      create: { itemId, warehouseId, quantity: quantityText },
      update: { quantity: { increment: quantityText } }
    });
  } else {
    const needed = formatMicrounits(-quantity);
    const changed = await tx.stock.updateMany({
      where: { itemId, warehouseId, quantity: { gte: needed } },
      data: { quantity: { decrement: needed } }
    });
    if (changed.count !== 1) {
      throw httpError(409, "Insufficient stock in the selected warehouse.");
    }
  }

  const result = await tx.stockMovement.create({
    data: {
      itemId,
      warehouseId,
      quantityDelta: quantityText,
      sourceType,
      sourceId,
      createdById: req.user.id,
      idempotencyKey
    }
  });
  await refreshLowStockAlert(tx, itemId);
  return result;
}

async function claimDraft(tx, model, id, status) {
  const result = await tx[model].updateMany({
    where: { id, status: "draft" },
    data: { status, ...(model === "stockTransfer" || model === "stockReturn" ? { processedAt: new Date() } : {}) }
  });
  if (result.count === 1) return;
  const current = await tx[model].findUnique({ where: { id }, select: { id: true } });
  if (!current) throw httpError(404, "Inventory document not found.");
  throw httpError(409, "Only draft inventory documents can be posted.");
}

async function createReceipt(req, res, next) {
  try {
    const body = objectBody(req.body, ["receiptNumber", "supplierId", "purchaseOrderId", "warehouseId", "items"]);
    const receiptNumber = requiredText(body.receiptNumber, "Receipt number", 40);
    const supplierId = requiredId(body.supplierId, "Supplier ID");
    const warehouseId = requiredId(body.warehouseId, "Warehouse ID");
    const purchaseOrderId = body.purchaseOrderId == null || body.purchaseOrderId === ""
      ? null
      : requiredId(body.purchaseOrderId, "Purchase order ID");
    const items = parseItems(body.items);
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.goodsReceiving.create({
        data: {
          receiptNumber,
          supplierId,
          purchaseOrderId,
          warehouseId,
          createdById: req.user.id,
          status: "draft",
          items: { create: items.map(({ itemId, quantityText }) => ({ itemId, quantity: quantityText })) }
        },
        include: { supplier: true, warehouse: true, purchaseOrder: true, items: { include: { item: true } } }
      });
      await writeAudit(tx, req, "receipt_create", "goods_receiving", created.id);
      return created;
    });
    return res.status(201).json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

async function validatePurchaseOrderReceipt(tx, receipt) {
  if (!receipt.purchaseOrderId) return;
  await tx.$queryRaw`SELECT "id" FROM "PurchaseOrder" WHERE "id" = ${receipt.purchaseOrderId}::uuid FOR UPDATE`;
  const order = await tx.purchaseOrder.findUnique({
    where: { id: receipt.purchaseOrderId },
    include: {
      items: true,
      receipts: {
        where: { id: { not: receipt.id }, status: "received" },
        include: { items: true }
      }
    }
  });
  if (!order) throw httpError(409, "The linked purchase order no longer exists.");
  if (order.supplierId !== receipt.supplierId) {
    throw httpError(400, "The receipt supplier must match the purchase order supplier.");
  }
  const ordered = new Map();
  for (const line of order.items) {
    if (line.itemId) ordered.set(line.itemId, (ordered.get(line.itemId) || 0n) + toMicrounits(line.quantity));
  }
  const previouslyReceived = new Map();
  for (const postedReceipt of order.receipts) {
    for (const line of postedReceipt.items) {
      previouslyReceived.set(line.itemId, (previouslyReceived.get(line.itemId) || 0n) + toMicrounits(line.quantity));
    }
  }
  const receivingNow = new Map();
  for (const line of receipt.items) {
    receivingNow.set(line.itemId, (receivingNow.get(line.itemId) || 0n) + toMicrounits(line.quantity));
  }
  for (const [itemId, quantity] of receivingNow) {
    const orderQuantity = ordered.get(itemId);
    if (orderQuantity === undefined) throw httpError(400, "Every received item must be present on the linked purchase order.");
    if ((previouslyReceived.get(itemId) || 0n) + quantity > orderQuantity) {
      throw httpError(409, "The receipt would exceed the remaining purchase order quantity.");
    }
  }
}

async function postReceipt(req, res, next) {
  try {
    const id = requiredId(req.params.id, "Receipt ID");
    const item = await prisma.$transaction(async (tx) => {
      await claimDraft(tx, "goodsReceiving", id, "received");
      const receipt = await tx.goodsReceiving.findUnique({
        where: { id },
        include: { items: true }
      });
      if (!receipt.warehouseId) throw httpError(409, "A warehouse is required before posting this receipt.");
      await validatePurchaseOrderReceipt(tx, receipt);
      for (const line of groupItems(receipt.items.map(({ itemId, quantity }) => ({
        itemId,
        quantity: toMicrounits(quantity)
      })))) {
        await applyStockMovement(tx, req, {
          ...line,
          warehouseId: receipt.warehouseId,
          sourceType: "goods_receipt",
          sourceId: receipt.id,
          idempotencyKey: `receipt:${receipt.id}:${line.itemId}`
        });
      }
      await writeAudit(tx, req, "receipt_post", "goods_receiving", id);
      return tx.goodsReceiving.findUnique({
        where: { id },
        include: { supplier: true, warehouse: true, purchaseOrder: true, items: { include: { item: true } } }
      });
    });
    return res.json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

async function createIssue(req, res, next) {
  try {
    const body = objectBody(req.body, ["issueNumber", "warehouseId", "items"]);
    const issueNumber = requiredText(body.issueNumber, "Issue number", 40);
    const warehouseId = requiredId(body.warehouseId, "Warehouse ID");
    const items = parseItems(body.items);
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.goodsIssue.create({
        data: {
          issueNumber,
          warehouseId,
          createdById: req.user.id,
          status: "draft",
          items: { create: items.map(({ itemId, quantityText }) => ({ itemId, quantity: quantityText })) }
        },
        include: { warehouse: true, items: { include: { item: true } } }
      });
      await writeAudit(tx, req, "issue_create", "goods_issue", created.id);
      return created;
    });
    return res.status(201).json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

async function postIssue(req, res, next) {
  try {
    const id = requiredId(req.params.id, "Issue ID");
    const item = await prisma.$transaction(async (tx) => {
      await claimDraft(tx, "goodsIssue", id, "issued");
      const issue = await tx.goodsIssue.findUnique({ where: { id }, include: { items: true } });
      if (!issue.warehouseId) throw httpError(409, "A warehouse is required before posting this issue.");
      for (const line of groupItems(issue.items.map(({ itemId, quantity }) => ({
        itemId,
        quantity: toMicrounits(quantity)
      })))) {
        await applyStockMovement(tx, req, {
          itemId: line.itemId,
          warehouseId: issue.warehouseId,
          quantity: -line.quantity,
          sourceType: "goods_issue",
          sourceId: issue.id,
          idempotencyKey: `issue:${issue.id}:${line.itemId}`
        });
      }
      await writeAudit(tx, req, "issue_post", "goods_issue", id);
      return tx.goodsIssue.findUnique({ where: { id }, include: { warehouse: true, items: { include: { item: true } } } });
    });
    return res.json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

async function createTransfer(req, res, next) {
  try {
    const body = objectBody(req.body, ["reference", "fromWarehouseId", "toWarehouseId", "items"]);
    const reference = requiredText(body.reference, "Transfer reference", 40);
    const fromWarehouseId = requiredId(body.fromWarehouseId, "Source warehouse ID");
    const toWarehouseId = requiredId(body.toWarehouseId, "Destination warehouse ID");
    if (fromWarehouseId === toWarehouseId) throw httpError(400, "Source and destination warehouses must be different.");
    const items = parseItems(body.items);
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.stockTransfer.create({
        data: {
          reference,
          fromWarehouseId,
          toWarehouseId,
          createdById: req.user.id,
          status: "draft",
          items: { create: items.map(({ itemId, quantityText }) => ({ itemId, quantity: quantityText })) }
        },
        include: {
          fromWarehouse: true,
          toWarehouse: true,
          items: { include: { item: true } }
        }
      });
      await writeAudit(tx, req, "transfer_create", "stock_transfer", created.id);
      return created;
    });
    return res.status(201).json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

async function postTransfer(req, res, next) {
  try {
    const id = requiredId(req.params.id, "Transfer ID");
    const item = await prisma.$transaction(async (tx) => {
      await claimDraft(tx, "stockTransfer", id, "completed");
      const transfer = await tx.stockTransfer.findUnique({ where: { id }, include: { items: true } });
      for (const line of groupItems(transfer.items.map(({ itemId, quantity }) => ({
        itemId,
        quantity: toMicrounits(quantity)
      })))) {
        const key = `transfer:${transfer.id}:${line.itemId}`;
        const outgoing = {
          ...line,
          warehouseId: transfer.fromWarehouseId,
          quantity: -line.quantity,
          sourceType: "stock_transfer_out",
          sourceId: transfer.id,
          idempotencyKey: `${key}:out`
        };
        const incoming = {
          ...line,
          warehouseId: transfer.toWarehouseId,
          sourceType: "stock_transfer_in",
          sourceId: transfer.id,
          idempotencyKey: `${key}:in`
        };
        if (transfer.fromWarehouseId < transfer.toWarehouseId) {
          await applyStockMovement(tx, req, outgoing);
          await applyStockMovement(tx, req, incoming);
        } else {
          await applyStockMovement(tx, req, incoming);
          await applyStockMovement(tx, req, outgoing);
        }
      }
      await writeAudit(tx, req, "transfer_post", "stock_transfer", id);
      return tx.stockTransfer.findUnique({
        where: { id },
        include: { fromWarehouse: true, toWarehouse: true, items: { include: { item: true } } }
      });
    });
    return res.json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

function idempotencyKey(req) {
  const key = req.get("idempotency-key");
  if (typeof key !== "string" || !/^[A-Za-z0-9._:-]{1,80}$/.test(key)) {
    throw httpError(400, "A valid Idempotency-Key header is required.");
  }
  return key;
}

async function createAdjustment(req, res, next) {
  try {
    const body = objectBody(req.body, ["itemId", "warehouseId", "quantity", "reason"]);
    const itemId = requiredId(body.itemId, "Item ID");
    const warehouseId = requiredId(body.warehouseId, "Warehouse ID");
    if (!isSignedQuantity(body.quantity)) {
      throw httpError(400, "Adjustment quantity must be a non-zero signed decimal with at most 6 decimal places.");
    }
    const quantity = toSignedMicrounits(body.quantity);
    const reason = requiredText(body.reason, "Reason", 500);
    const key = `adjustment:${idempotencyKey(req)}`;
    const result = await prisma.$transaction(async (tx) => {
      const adjustment = await tx.stockAdjustment.create({
        data: { itemId, warehouseId, createdById: req.user.id, quantity: formatMicrounits(quantity), reason }
      });
      await applyStockMovement(tx, req, {
        itemId,
        warehouseId,
        quantity,
        sourceType: "stock_adjustment",
        sourceId: adjustment.id,
        idempotencyKey: key
      });
      await writeAudit(tx, req, "adjustment_create", "stock_adjustment", adjustment.id);
      return tx.stockAdjustment.findUnique({
        where: { id: adjustment.id },
        include: { item: true, warehouse: true, createdBy: { select: { id: true, username: true } } }
      });
    });
    return res.status(201).json({ item: result });
  } catch (error) {
    return respondError(error, next);
  }
}

async function createReturn(req, res, next) {
  try {
    const body = objectBody(req.body, ["returnNumber", "returnType", "warehouseId", "reason", "items"]);
    const returnNumber = requiredText(body.returnNumber, "Return number", 40);
    if (!["customer", "supplier"].includes(body.returnType)) {
      throw httpError(400, "Return type must be customer or supplier.");
    }
    const warehouseId = requiredId(body.warehouseId, "Warehouse ID");
    const reason = requiredText(body.reason, "Reason", 500);
    const items = parseItems(body.items);
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.stockReturn.create({
        data: {
          returnNumber,
          returnType: body.returnType,
          warehouseId,
          createdById: req.user.id,
          reason,
          status: "draft",
          items: { create: items.map(({ itemId, quantityText }) => ({ itemId, quantity: quantityText })) }
        },
        include: { warehouse: true, items: { include: { item: true } } }
      });
      await writeAudit(tx, req, "return_create", "stock_return", created.id);
      return created;
    });
    return res.status(201).json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

async function postReturn(req, res, next) {
  try {
    const id = requiredId(req.params.id, "Return ID");
    const item = await prisma.$transaction(async (tx) => {
      await claimDraft(tx, "stockReturn", id, "completed");
      const stockReturn = await tx.stockReturn.findUnique({ where: { id }, include: { items: true } });
      for (const line of groupItems(stockReturn.items.map(({ itemId, quantity }) => ({
        itemId,
        quantity: toMicrounits(quantity)
      })))) {
        const isCustomerReturn = stockReturn.returnType === "customer";
        await applyStockMovement(tx, req, {
          itemId: line.itemId,
          warehouseId: stockReturn.warehouseId,
          quantity: isCustomerReturn ? line.quantity : -line.quantity,
          sourceType: isCustomerReturn ? "customer_return" : "supplier_return",
          sourceId: stockReturn.id,
          idempotencyKey: `return:${stockReturn.id}:${line.itemId}`
        });
      }
      await writeAudit(tx, req, "return_post", "stock_return", id);
      return tx.stockReturn.findUnique({
        where: { id },
        include: { warehouse: true, items: { include: { item: true } } }
      });
    });
    return res.json({ item });
  } catch (error) {
    return respondError(error, next);
  }
}

function listHandler(model, include, options) {
  return async function list(req, res, next) {
    try {
      const { page, limit, skip, where } = listOptions(req, options);
      const [items, total] = await Promise.all([
        prisma[model].findMany({
          where,
          include,
          skip,
          take: limit,
          orderBy: model === "goodsReceiving"
            ? { receivedAt: "desc" }
            : model === "goodsIssue"
              ? { issuedAt: "desc" }
              : model === "stockMovement"
                ? { occurredAt: "desc" }
                : { createdAt: "desc" }
        }),
        prisma[model].count({ where })
      ]);
      return res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) {
      return respondError(error, next);
    }
  };
}

const listReceipts = listHandler("goodsReceiving", {
  supplier: true,
  warehouse: true,
  purchaseOrder: true,
  createdBy: { select: { id: true, username: true } },
  items: { include: { item: true } }
}, { searchFields: ["receiptNumber"] });
const listIssues = listHandler("goodsIssue", {
  warehouse: true,
  createdBy: { select: { id: true, username: true } },
  items: { include: { item: true } }
}, { searchFields: ["issueNumber"] });
const listTransfers = listHandler("stockTransfer", {
  fromWarehouse: true,
  toWarehouse: true,
  createdBy: { select: { id: true, username: true } },
  items: { include: { item: true } }
}, { supportsWarehouse: false, searchFields: ["reference"] });
const listAdjustments = listHandler("stockAdjustment", {
  item: true,
  warehouse: true,
  createdBy: { select: { id: true, username: true } }
}, { supportsStatus: false, searchFields: ["reason", "item.name"] });
const listReturns = listHandler("stockReturn", {
  warehouse: true,
  createdBy: { select: { id: true, username: true } },
  items: { include: { item: true } }
}, { searchFields: ["returnNumber", "reason"] });
const listMovements = listHandler("stockMovement", {
  item: true,
  warehouse: true,
  createdBy: { select: { id: true, username: true } }
}, { supportsWarehouse: true, supportsStatus: false, searchFields: ["sourceType", "item.name", "item.sku", "warehouse.name"] });

async function valuation(req, res, next) {
  try {
    const { page, limit, skip, search, warehouseId } = listOptions(req, {
      supportsStatus: false,
      searchFields: ["item.name", "item.sku"]
    });
    const where = {
      ...(warehouseId ? { warehouseId } : {}),
      ...(search ? {
        item: {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { sku: { contains: search, mode: "insensitive" } }
          ]
        }
      } : {})
    };
    const searchPattern = search ? `%${search}%` : null;
    const [items, total, totals] = await Promise.all([
      prisma.stock.findMany({
        where,
        include: { item: { select: { id: true, sku: true, name: true, unitCost: true, unit: true } }, warehouse: true },
        skip,
        take: limit,
        orderBy: [{ item: { name: "asc" } }, { warehouse: { name: "asc" } }]
      }),
      prisma.stock.count({ where }),
      prisma.$queryRaw`
        SELECT COALESCE(SUM(s."quantity"), 0)::text AS "totalQuantity",
          COALESCE(ROUND(SUM(s."quantity" * i."unitCost"), 2), 0)::text AS "totalValue"
        FROM "Stock" s
        JOIN "InventoryItem" i ON i.id = s."itemId"
        WHERE (${warehouseId}::uuid IS NULL OR s."warehouseId" = ${warehouseId}::uuid)
          AND (${searchPattern}::text IS NULL OR i."name" ILIKE ${searchPattern} OR i."sku" ILIKE ${searchPattern})
      `
    ]);
    return res.json({
      items: items.map((stock) => ({
        id: stock.id,
        item: stock.item,
        warehouse: stock.warehouse,
        quantity: stock.quantity.toString(),
        unitCost: stock.item.unitCost.toString(),
        value: stock.quantity.mul(stock.item.unitCost).toFixed(2)
      })),
      valuation: totals[0],
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return respondError(error, next);
  }
}

async function catalog(req, res, next) {
  try {
    const permissions = new Set((req.user?.role?.permissions || [])
      .map(({ resource, action }) => `${resource}:${action}`));
    const canReceiveGoods = permissions.has("goods_receiving:read");
    const [items, warehouses, suppliers, purchaseOrders] = await Promise.all([
      prisma.inventoryItem.findMany({
        where: { isActive: true },
        select: { id: true, sku: true, name: true, unit: { select: { name: true, code: true } } },
        orderBy: { name: "asc" },
        take: 500
      }),
      prisma.warehouse.findMany({
        select: { id: true, code: true, name: true },
        orderBy: { name: "asc" },
        take: 500
      }),
      canReceiveGoods ? prisma.supplier.findMany({
        where: { status: "active" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
        take: 500
      }) : [],
      canReceiveGoods ? prisma.purchaseOrder.findMany({
        select: { id: true, orderNumber: true, supplierId: true, status: true },
        orderBy: { orderedAt: "desc" },
        take: 500
      }) : []
    ]);
    return res.json({ items, warehouses, suppliers, purchaseOrders });
  } catch (error) {
    return respondError(error, next);
  }
}

module.exports = {
  applyStockMovement,
  catalog,
  createAdjustment,
  createIssue,
  createReceipt,
  createReturn,
  createTransfer,
  listAdjustments,
  listIssues,
  listMovements,
  listReceipts,
  listReturns,
  listTransfers,
  postIssue,
  postReceipt,
  postReturn,
  postTransfer,
  valuation
};
