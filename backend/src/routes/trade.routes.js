const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { authorizePermissions } = require("../middleware/authorize");
const trade = require("../controllers/trade.controller");

const router = express.Router();
router.use(requireAuth);

function requireAnyPermission(...needed) {
  return (req, res, next) => {
    const granted = new Set((req.user?.role?.permissions || []).map(({ resource, action }) => `${resource}:${action}`));
    if (!needed.some((permission) => granted.has(permission))) {
      return res.status(403).json({ error: "You do not have permission to access this resource." });
    }
    return next();
  };
}

router.get("/lookups", requireAnyPermission("purchases:read", "sales:read"), trade.lookups);

// Procurement
router.get("/purchase-orders", authorizePermissions("purchases:read"), trade.listPurchaseOrders);
router.post("/purchase-orders", authorizePermissions("purchases:create"), trade.createPurchaseOrder);
router.post("/purchase-orders/:id/approve", authorizePermissions("purchases:update"), trade.approvePurchaseOrder);
router.post("/purchase-orders/:id/cancel", authorizePermissions("purchases:update"), trade.cancelPurchaseOrder);
router.post("/purchase-orders/:id/receive", authorizePermissions("purchases:update", "goods_receiving:create"), trade.receivePurchaseOrder);
router.post("/purchase-orders/:id/invoice", authorizePermissions("purchases:update", "supplier_invoices:create"), trade.invoicePurchaseOrder);

// Sales
router.get("/sales-orders", authorizePermissions("sales:read"), trade.listSalesOrders);
router.post("/sales-orders", authorizePermissions("sales:create"), trade.createSalesOrder);
router.post("/sales-orders/:id/approve", authorizePermissions("sales:update"), trade.approveSalesOrder);
router.post("/sales-orders/:id/deliver", authorizePermissions("sales:update"), trade.deliverSalesOrder);
router.post("/sales-orders/:id/invoice", authorizePermissions("sales:update", "invoices:create"), trade.invoiceSalesOrder);
router.post("/invoices/:id/payments", authorizePermissions("payments:create"), trade.recordInvoicePayment);

module.exports = router;
