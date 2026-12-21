const express = require("express");
const { rateLimit } = require("express-rate-limit");
const {
  register,
  login,
  logout,
  getCurrentUser,
  changePassword,
  forgotPassword,
  resetPassword,
  refresh,
  getNotificationPreferences,
  updateNotificationPreferences
} = require("../controllers/auth.controller");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Try again in 15 minutes." }
});
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many session refresh attempts. Try again later." },
  skip: (req) => !/(?:^|;\s*)smart_erp_refresh=[^;]+/.test(req.get("cookie") || "")
});
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Try again later." }
});

router.post("/forgot-password", registrationLimiter, forgotPassword);
router.post("/reset-password", registrationLimiter, resetPassword);
<<<<<<< HEAD
router.post("/refresh", refreshLimiter, refresh);
=======
<<<<<<< HEAD
router.post("/refresh", signInLimiter, refresh);
=======
router.post("/refresh", refreshLimiter, refresh);
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
router.post("/register", registrationLimiter, register);
router.post("/login", signInLimiter, login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/password", requireAuth, changePassword);
router.get("/notification-preferences", requireAuth, getNotificationPreferences);
router.put("/notification-preferences", requireAuth, updateNotificationPreferences);

module.exports = router;
