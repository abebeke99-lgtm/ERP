const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { config } = require("./config/env");
const createHealthRouter = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const taskRoutes = require("./routes/task.routes");
const notificationRoutes = require("./routes/notification.routes");
const adminRoutes = require("./routes/admin.routes");
const contactRoutes = require("./routes/contact.routes");
const erpRoutes = require("./routes/erp.routes");
<<<<<<< HEAD
=======
<<<<<<< HEAD
const leaveRoutes = require("./routes/leave.routes");
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const stockRoutes = require("./routes/stock.routes");
const leaveRoutes = require("./routes/leave.routes");
const tradeRoutes = require("./routes/trade.routes");
const payrollRoutes = require("./routes/payroll.routes");
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: config.clientOrigins, credentials: true }));
app.use((req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.get("origin");
    const referer = req.get("referer");
    if (origin && !config.clientOrigins.includes(origin)) {
      return res.status(403).json({ error: "Cross-origin requests are not allowed." });
    }
    if (!origin && referer) {
      try {
        if (!config.clientOrigins.includes(new URL(referer).origin)) {
          return res.status(403).json({ error: "Cross-origin requests are not allowed." });
        }
      } catch {
        return res.status(403).json({ error: "Cross-origin requests are not allowed." });
      }
    }
  }
  return next();
});
app.use(express.json({ limit: "100kb" }));
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false
}));
const healthRoutes = createHealthRouter();
app.use("/health", healthRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/erp", erpRoutes);
<<<<<<< HEAD
=======
<<<<<<< HEAD
app.use("/api/leave-requests", leaveRoutes);
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
app.use("/api/stock", stockRoutes);
app.use("/api/leave-requests", leaveRoutes);
app.use("/api/trade", tradeRoutes);
app.use("/api/payroll-runs", payrollRoutes);
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
app.use(notFound);
app.use(errorHandler);

module.exports = app;
