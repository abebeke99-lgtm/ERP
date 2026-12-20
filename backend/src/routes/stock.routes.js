const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { authorizePermissions } = require("../middleware/authorize");
const stock = require("../controllers/stock.controller");

const router = express.Router();
router.use(requireAuth);

function requireInventoryRead(req, res, next) {
  const permissions = new Set((req.user?.role?.permissions || [])
    .map(({ resource, action }) => `${resource}:${action}`));
  const readPermissions = [
    "goods_receiving:read",
    "goods_issues:read",
    "stock_transfers:read",
    "stock_adjustments:read",
    "stock_returns:read",
    "stock_movements:read",
    "stock_valuation:read"
  ];
  if (!readPermissions.some((permission) => permissions.has(permission))) {
    return res.status(403).json({ error: "You do not have permission to access this resource." });
  }
  return next();
}

function authorizeReturnCreate(req, res, next) {
  const returnType = req.body?.returnType;
  if (!["customer", "supplier"].includes(returnType)) return next();
  const permissions = new Set((req.user?.role?.permissions || [])
    .map(({ resource, action }) => `${resource}:${action}`));
  const requiredPermission = `${returnType}_returns:create`;
  if (permissions.has("stock_returns:create") || permissions.has(requiredPermission)) return next();
  return res.status(403).json({ error: "You do not have permission to create this return type." });
}

router.get("/catalog", requireInventoryRead, stock.catalog);
router.get("/receipts", authorizePermissions("goods_receiving:read"), stock.listReceipts);
router.post("/receipts", authorizePermissions("goods_receiving:create"), stock.createReceipt);
router.post("/receipts/:id/post", authorizePermissions("goods_receiving:approve"), stock.postReceipt);

router.get("/issues", authorizePermissions("goods_issues:read"), stock.listIssues);
router.post("/issues", authorizePermissions("goods_issues:create"), stock.createIssue);
router.post("/issues/:id/post", authorizePermissions("goods_issues:approve"), stock.postIssue);

router.get("/transfers", authorizePermissions("stock_transfers:read"), stock.listTransfers);
router.post("/transfers", authorizePermissions("stock_transfers:create"), stock.createTransfer);
router.post("/transfers/:id/post", authorizePermissions("stock_transfers:approve"), stock.postTransfer);

router.get("/adjustments", authorizePermissions("stock_adjustments:read"), stock.listAdjustments);
router.post("/adjustments", authorizePermissions("stock_adjustments:create"), stock.createAdjustment);

router.get("/returns", authorizePermissions("stock_returns:read"), stock.listReturns);
router.post("/returns", authorizeReturnCreate, stock.createReturn);
router.post("/returns/:id/post", authorizePermissions("stock_returns:approve"), stock.postReturn);

router.get("/movements", authorizePermissions("stock_movements:read"), stock.listMovements);
router.get("/valuation", authorizePermissions("stock_valuation:read"), stock.valuation);

module.exports = router;
