const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { submitContactMessage } = require("../controllers/contact.controller");

const router = express.Router();
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many contact submissions. Try again later." }
});

router.post("/", contactLimiter, submitContactMessage);

module.exports = router;
