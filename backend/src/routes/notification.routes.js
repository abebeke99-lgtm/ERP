const express = require("express");
const { requireAuth } = require("../middleware/auth");
const {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead
} = require("../controllers/notification.controller");

const router = express.Router();

router.use(requireAuth);
router.get("/", listNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);

module.exports = router;
