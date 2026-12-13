const express = require("express");
const { rateLimit } = require("express-rate-limit");
const {
  register,
  login,
  logout,
  getCurrentUser,
  changePassword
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
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Try again later." }
});

router.post("/register", registrationLimiter, register);
router.post("/login", signInLimiter, login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/password", requireAuth, changePassword);

module.exports = router;
