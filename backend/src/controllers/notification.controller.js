const { prisma } = require("../config/database");
const { createReminderNotifications } = require("./task.controller");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validId(value) {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function positiveInteger(value, fallback, maximum) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw httpError(400, "Pagination values must be positive integers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw httpError(400, "Pagination values must be positive integers.");
  }
  return Math.min(parsed, maximum);
}

function presentNotification(notification) {
  return {
    ...notification,
    _id: notification.id,
    sourceTask: notification.sourceTask
      ? { ...notification.sourceTask, _id: notification.sourceTask.id }
      : null
  };
}

async function listNotifications(req, res, next) {
  try {
    await createReminderNotifications(req.user);
    const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
    const limit = positiveInteger(req.query.limit, 20, 100);
    const userId = req.user.id || req.user._id;
    const where = { userId };
    if (req.query.unread !== undefined) {
      if (!["true", "false"].includes(req.query.unread)) {
        throw httpError(400, "Unread filter must be true or false.");
      }
<<<<<<< HEAD
      if (req.query.unread === "true") where.readAt = null;
      else where.NOT = { readAt: null };
=======
      where.readAt = req.query.unread === "true" ? null : { not: null };
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        include: { sourceTask: { select: { id: true, title: true, status: true, dueDate: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, readAt: null } })
    ]);
    return res.json({
      notifications: notifications.map(presentNotification),
      unreadCount,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return next(error);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Notification ID is invalid.");
    const userId = req.user.id || req.user._id;
    const result = await prisma.notification.updateMany({
      where: { id: req.params.id, userId },
      data: { readAt: new Date() }
    });
    if (result.count !== 1) return res.status(404).json({ error: "Notification not found." });
    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id },
      include: { sourceTask: { select: { id: true, title: true, status: true, dueDate: true } } }
    });
    return res.json({ notification: presentNotification(notification) });
  } catch (error) {
    return next(error);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    const result = await prisma.notification.updateMany({
      where: { userId: req.user.id || req.user._id, readAt: null },
      data: { readAt: new Date() }
    });
    return res.json({ updated: result.count });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listNotifications, markAllNotificationsRead, markNotificationRead };
