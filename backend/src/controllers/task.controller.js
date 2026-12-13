const { prisma } = require("../config/database");
const {
  canAssignTasks,
  canAssignTo,
  canChangeTaskStatus,
  canDeleteTask,
  canManageTask,
  hasTaskManagementPermission,
  isAdministrator
} = require("../services/taskAuthorization");

const TASK_STATUSES = ["pending", "in_progress", "completed"];
const TASK_PRIORITIES = ["low", "medium", "high", "urgent"];
const EDITABLE_FIELDS = ["title", "description", "priority", "category", "startDate", "dueDate", "reminderAt", "assignedTo"];
const SORT_FIELDS = ["title", "priority", "status", "startDate", "dueDate", "createdAt", "updatedAt"];
const ROLE_PREFIXES = {
  administrator: "admin",
  finance_accounting_officer: "finance",
  auditor: "auditor",
  hr_manager: "hr",
  store_keeper: "store",
  procurement_officer: "procurement",
  sales_officer: "sales",
  employee: "employee"
};
const TASK_INCLUDE = {
  createdBy: { select: { id: true, username: true, firstName: true, lastName: true } },
  assignedTo: { select: { id: true, username: true, firstName: true, lastName: true, email: true } },
  updatedBy: { select: { id: true, username: true, firstName: true, lastName: true } }
};

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validId(value) {
  return typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function requestObject(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw httpError(400, "A JSON request body is required.");
  }
  return body;
}

function rejectUnknownFields(body, allowedFields) {
  const unknown = Object.keys(body).find((key) => !allowedFields.includes(key));
  if (unknown) throw httpError(400, `Unsupported task field: ${unknown}.`);
}

function parseDate(value, field, allowNull = true) {
  if (value === null || value === "") {
    if (allowNull) return null;
    throw httpError(400, `${field} is required.`);
  }
  if (typeof value !== "string") throw httpError(400, `${field} must be a valid date string.`);
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw httpError(400, `${field} must be a valid date string.`);
  return date;
}

function parseTaskFields(body, { partial = false } = {}) {
  rejectUnknownFields(body, EDITABLE_FIELDS);
  const fields = {};

  if (!partial || Object.hasOwn(body, "title")) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 160) {
      throw httpError(400, "Task title is required and must be at most 160 characters.");
    }
    fields.title = body.title.trim();
  }
  if (!partial || Object.hasOwn(body, "description")) {
    const description = body.description === undefined ? "" : body.description;
    if (typeof description !== "string" || description.length > 2000) {
      throw httpError(400, "Task description must be text with at most 2000 characters.");
    }
    fields.description = description.trim();
  }
  if (!partial || Object.hasOwn(body, "priority")) {
    const priority = body.priority === undefined ? "medium" : body.priority;
    if (!TASK_PRIORITIES.includes(priority)) {
      throw httpError(400, "Task priority must be low, medium, high, or urgent.");
    }
    fields.priority = priority;
  }
  if (!partial || Object.hasOwn(body, "category")) {
    const category = body.category === undefined ? "general" : body.category;
    if (typeof category !== "string" || category.trim().length > 80) {
      throw httpError(400, "Task category must be text with at most 80 characters.");
    }
    fields.category = category.trim().toLowerCase() || "general";
  }
  if (!partial || Object.hasOwn(body, "startDate")) {
    fields.startDate = body.startDate === undefined && !partial
      ? new Date()
      : parseDate(body.startDate, "Start date", false);
  }
  if (Object.hasOwn(body, "dueDate") || !partial) {
    fields.dueDate = parseDate(body.dueDate === undefined ? null : body.dueDate, "Due date");
  }
  if (Object.hasOwn(body, "reminderAt") || !partial) {
    fields.reminderAt = parseDate(body.reminderAt === undefined ? null : body.reminderAt, "Reminder time");
  }
  if (fields.dueDate && fields.startDate && fields.dueDate < fields.startDate) {
    throw httpError(400, "Task due date must be on or after the task start date.");
  }
  if (fields.reminderAt && fields.dueDate && fields.reminderAt > fields.dueDate) {
    throw httpError(400, "Task reminder must be on or before the task due date.");
  }
  return fields;
}

function sameId(left, right) {
  return String(left?.id || left?._id || left || "") === String(right?.id || right?._id || right || "");
}

function reminderUrl(user) {
  const prefix = ROLE_PREFIXES[user?.role?.slug];
  return prefix ? `/${prefix}/tasks-and-to-do/my-tasks` : null;
}

function canAssignInScope(user) {
  return canAssignTasks(user) && (isAdministrator(user) || Boolean(user.department));
}

function taskPermissions(user, task) {
  return {
    canEdit: canManageTask(user, task),
    canDelete: canDeleteTask(user, task),
    canChangeStatus: canChangeTaskStatus(user, task)
  };
}

function mapRelatedUser(user) {
  return user ? { ...user, _id: user.id } : null;
}

function presentTask(task, user, now = new Date()) {
  const result = {
    ...task,
    _id: task.id,
    createdBy: mapRelatedUser(task.createdBy),
    assignedTo: mapRelatedUser(task.assignedTo),
    updatedBy: mapRelatedUser(task.updatedBy)
  };
  if (result.status !== "completed" && result.dueDate && new Date(result.dueDate) < now) {
    result.status = "overdue";
  }
  result.permissions = taskPermissions(user, task);
  return result;
}

function taskScopeForList(user) {
  if (isAdministrator(user)) return {};
  const OR = [
    { createdById: user.id || user._id },
    { assignedToId: user.id || user._id }
  ];
  if (hasTaskManagementPermission(user) && user.department) {
    OR.push({ departmentId: user.department });
  }
  return { OR };
}

function taskViewScope(user, view) {
  const visibility = taskScopeForList(user);
  if (view === undefined || view === "all") return visibility;
  if (view !== "mine") throw httpError(400, "Task view must be mine or all.");
  return {
    AND: [
      visibility,
      { OR: [{ createdById: user.id || user._id }, { assignedToId: user.id || user._id }] }
    ]
  };
}

async function findAssignee(user, assignedTo) {
  const requestedId = assignedTo || user.id || user._id;
  if (!validId(requestedId)) throw httpError(400, "Assigned user ID is invalid.");
  const assignee = sameId(user.id || user._id, requestedId)
    ? { id: user.id || user._id, departmentId: user.department, status: user.status }
    : await prisma.user.findFirst({
      where: { id: requestedId, status: "active" },
      select: { id: true, departmentId: true, status: true }
    });
  if (!assignee || assignee.status !== "active") {
    throw httpError(404, "The assigned user was not found or is not active.");
  }
  const normalized = { ...assignee, _id: assignee.id, department: assignee.departmentId };
  if (!canAssignTo(user, normalized)) {
    throw httpError(403, "You may assign tasks only to yourself or users in your authorized scope.");
  }
  return normalized;
}

function taskQueryFilter(user, query, now = new Date()) {
  const clauses = [];
  const view = taskViewScope(user, query.view);
  if (Array.isArray(view.AND)) {
    clauses.push(...view.AND.filter((clause) => Object.keys(clause).length));
  } else if (Object.keys(view).length) {
    clauses.push(view);
  }

  if (query.status) {
    if (!["pending", "in_progress", "completed", "overdue"].includes(query.status)) {
      throw httpError(400, "Task status filter is invalid.");
    }
    clauses.push(query.status === "overdue"
      ? { status: { not: "completed" }, dueDate: { lt: now } }
      : { status: query.status });
  }
  if (query.priority) {
    if (!TASK_PRIORITIES.includes(query.priority)) throw httpError(400, "Task priority filter is invalid.");
    clauses.push({ priority: query.priority });
  }
  if (query.category) {
    if (query.category.length > 80) throw httpError(400, "Task category filter is too long.");
    clauses.push({ category: query.category.toLowerCase() });
  }
  if (query.due === "upcoming") {
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    clauses.push({ status: { not: "completed" }, dueDate: { gt: now, lte: end } });
  } else if (query.due === "today") {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    clauses.push({ status: { not: "completed" }, dueDate: { gte: start, lt: end } });
  } else if (query.due && query.due !== "overdue") {
    throw httpError(400, "Due-date filter must be today, upcoming, or overdue.");
  } else if (query.due === "overdue" && query.status !== "overdue") {
    clauses.push({ status: { not: "completed" }, dueDate: { lt: now } });
  }

  if (query.q !== undefined) {
    if (typeof query.q !== "string" || query.q.length > 100) {
      throw httpError(400, "Task search text must be at most 100 characters.");
    }
    const search = query.q.trim();
    if (search) {
      clauses.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } }
        ]
      });
    }
  }

  if (query.from !== undefined || query.to !== undefined) {
    if (typeof query.from !== "string" || typeof query.to !== "string") {
      throw httpError(400, "Calendar date range requires both from and to values.");
    }
    const from = parseDate(query.from, "Calendar start", false);
    const to = parseDate(query.to, "Calendar end", false);
    if (from > to) throw httpError(400, "Calendar start must be on or before calendar end.");
    if (to.getTime() - from.getTime() > 62 * 24 * 60 * 60 * 1000) {
      throw httpError(400, "Calendar date range cannot exceed 62 days.");
    }
    clauses.push({
      startDate: { lte: to },
      OR: [
        { dueDate: null, startDate: { gte: from } },
        { dueDate: { gte: from } }
      ]
    });
  }
  return clauses.length ? { AND: clauses } : {};
}

function positiveInteger(value, fallback, maximum) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw httpError(400, "Pagination values must be positive integers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw httpError(400, "Pagination values must be positive integers.");
  return Math.min(parsed, maximum);
}

async function writeTaskAudit(tx, req, action, task, fields = []) {
  await tx.auditLog.create({
    data: {
      actorId: req.user.id || req.user._id,
      actorRole: req.user.role?.slug || req.user.role?.name || "user",
      action: `task.${action}`,
      resource: "task",
      resourceId: task.id,
      requestId: typeof req.get("x-request-id") === "string" ? req.get("x-request-id").slice(0, 100) : null,
      changes: fields.length ? { fields } : undefined,
      metadata: {
        status: task.status,
        priority: task.priority,
        createdBy: task.createdById,
        assignedTo: task.assignedToId,
        department: task.departmentId
      }
    }
  });
}

async function upsertAssignmentNotification(tx, task, assignee, actor) {
  if (sameId(assignee.id, actor.id || actor._id)) return;
  const dedupeKey = `task:${task.id}:assigned:${assignee.id}:${task.updatedAt.getTime()}`;
  await tx.notification.upsert({
    where: { dedupeKey },
    create: {
      userId: assignee.id,
      type: "task_assigned",
      title: "A task was assigned to you",
      message: task.title,
      sourceTaskId: task.id,
      dedupeKey
    },
    update: {}
  });
}

async function createReminderNotifications(user) {
  const now = new Date();
  const tasks = await prisma.task.findMany({
    where: {
      assignedToId: user.id || user._id,
      status: { not: "completed" },
      reminderAt: { lte: now }
    },
    select: { id: true, title: true }
  });
  for (const task of tasks) {
    const dedupeKey = `task:${task.id}:reminder`;
    await prisma.notification.upsert({
      where: { dedupeKey },
      create: {
        userId: user.id || user._id,
        type: "task_reminder",
        title: "Task reminder",
        message: task.title,
        sourceTaskId: task.id,
        link: reminderUrl(user),
        dedupeKey
      },
      update: {}
    });
  }
}

async function listTasks(req, res, next) {
  try {
    const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
    const limit = positiveInteger(req.query.limit, 25, 100);
    const sortBy = req.query.sortBy || "dueDate";
    if (!SORT_FIELDS.includes(sortBy)) throw httpError(400, "Task sort field is invalid.");
    const sortOrder = req.query.sortOrder || "asc";
    if (!["asc", "desc"].includes(sortOrder)) throw httpError(400, "Task sort order must be asc or desc.");
    const where = taskQueryFilter(req.user, req.query);
    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: TASK_INCLUDE,
        orderBy: [{ [sortBy]: sortOrder }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.task.count({ where })
    ]);
    return res.json({
      tasks: tasks.map((task) => presentTask(task, req.user)),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      capabilities: { canAssign: canAssignInScope(req.user) }
    });
  } catch (error) {
    return next(error);
  }
}

async function getTaskSummary(req, res, next) {
  try {
    const base = taskViewScope(req.user, req.query.view);
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const nextWeek = new Date(tomorrowStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const where = (...filters) => ({ AND: [base, ...filters] });
    const active = { status: { not: "completed" } };
    const [total, pending, inProgress, completed, overdue, dueToday, upcoming, priorityCounts] = await Promise.all([
      prisma.task.count({ where: base }),
      prisma.task.count({ where: where({ status: "pending" }, { OR: [{ dueDate: null }, { dueDate: { gte: now } }] }) }),
      prisma.task.count({ where: where({ status: "in_progress" }, { OR: [{ dueDate: null }, { dueDate: { gte: now } }] }) }),
      prisma.task.count({ where: where({ status: "completed" }) }),
      prisma.task.count({ where: where(active, { dueDate: { lt: now } }) }),
      prisma.task.count({ where: where(active, { dueDate: { gte: todayStart, lt: tomorrowStart } }) }),
      prisma.task.count({ where: where(active, { dueDate: { gte: tomorrowStart, lt: nextWeek } }) }),
      prisma.task.groupBy({
        by: ["priority"],
        where: where(active),
        _count: { _all: true }
      })
    ]);
    const byPriority = Object.fromEntries(TASK_PRIORITIES.map((priority) => [
      priority,
      priorityCounts.find((row) => row.priority === priority)?._count._all || 0
    ]));
    return res.json({
      total, pending, inProgress, completed, overdue, dueToday, upcoming,
      completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
      byPriority,
      capabilities: { canAssign: canAssignInScope(req.user) }
    });
  } catch (error) {
    return next(error);
  }
}

async function listAssignees(req, res, next) {
  try {
    if (!canAssignInScope(req.user)) {
      return res.status(403).json({ error: "Task assignment is not permitted for your role or department." });
    }
    const users = await prisma.user.findMany({
      where: {
        status: "active",
        ...(isAdministrator(req.user) ? {} : { departmentId: req.user.department })
      },
      select: { id: true, username: true, firstName: true, lastName: true, email: true, departmentId: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }, { username: "asc" }],
      take: 500
    });
    return res.json({
      assignees: users.map((user) => ({ ...user, _id: user.id, department: user.departmentId }))
    });
  } catch (error) {
    return next(error);
  }
}

async function getTaskActivity(req, res, next) {
  try {
    const entries = await prisma.auditLog.findMany({
      where: { resource: "task", action: { startsWith: "task." } },
      include: { actor: { select: { id: true, username: true, firstName: true, lastName: true } } },
      orderBy: { occurredAt: "desc" },
      take: 100
    });
    const activity = entries.filter((entry) => {
      if (isAdministrator(req.user)) return true;
      const metadata = entry.metadata || {};
      return entry.actorId === (req.user.id || req.user._id)
        || metadata.createdBy === (req.user.id || req.user._id)
        || metadata.assignedTo === (req.user.id || req.user._id)
        || (hasTaskManagementPermission(req.user)
          && req.user.department
          && metadata.department === req.user.department);
    }).slice(0, 20).map((entry) => ({
      id: entry.id,
      occurredAt: entry.occurredAt,
      actor: entry.actor
        ? [entry.actor.firstName, entry.actor.lastName].filter(Boolean).join(" ") || entry.actor.username
        : entry.actorRole,
      action: entry.action,
      taskId: entry.resourceId,
      status: entry.metadata?.status || null,
      priority: entry.metadata?.priority || null,
      changedFields: entry.changes?.fields || []
    }));
    return res.json({ activity });
  } catch (error) {
    return next(error);
  }
}

async function getTask(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Task ID is invalid.");
    const task = await prisma.task.findFirst({
      where: { AND: [{ id: req.params.id }, taskScopeForList(req.user)] },
      include: TASK_INCLUDE
    });
    if (!task) return res.status(404).json({ error: "Task not found." });
    return res.json({ task: presentTask(task, req.user) });
  } catch (error) {
    return next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const body = requestObject(req.body);
    const fields = parseTaskFields(body);
    const assignee = await findAssignee(req.user, body.assignedTo);
    const task = await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          ...fields,
          assignedToId: assignee.id,
          createdById: req.user.id || req.user._id,
          departmentId: assignee.departmentId || null,
          updatedById: req.user.id || req.user._id,
          status: "pending"
        },
        include: TASK_INCLUDE
      });
      await tx.taskAssignment.create({
        data: {
          taskId: created.id,
          userId: assignee.id,
          assignedById: req.user.id || req.user._id
        }
      });
      await writeTaskAudit(tx, req, "created", created, Object.keys(fields));
      await upsertAssignmentNotification(tx, created, assignee, req.user);
      return created;
    });
    return res.status(201).json({ task: presentTask(task, req.user) });
  } catch (error) {
    return next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Task ID is invalid.");
    const body = requestObject(req.body);
    if (Object.hasOwn(body, "status")) throw httpError(400, "Use PATCH /api/tasks/:id/status to change task status.");
    const fields = parseTaskFields(body, { partial: true });
    if (Object.keys(fields).length === 0 && !Object.hasOwn(body, "assignedTo")) {
      throw httpError(400, "At least one editable task field is required.");
    }
    const task = await prisma.task.findFirst({
      where: { AND: [{ id: req.params.id }, taskScopeForList(req.user)] },
      include: TASK_INCLUDE
    });
    if (!task) return res.status(404).json({ error: "Task not found." });
    if (!canManageTask(req.user, task)) {
      return res.status(403).json({ error: "You may edit only personal tasks or tasks in your authorized management scope." });
    }

    let assignee;
    if (Object.hasOwn(body, "assignedTo")) {
      assignee = await findAssignee(req.user, body.assignedTo);
      fields.assignedToId = assignee.id;
      fields.departmentId = assignee.departmentId || null;
    }
    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.task.update({
        where: { id: task.id },
        data: { ...fields, updatedById: req.user.id || req.user._id },
        include: TASK_INCLUDE
      });
      if (assignee && !sameId(assignee.id, task.assignedToId)) {
        await tx.taskAssignment.create({
          data: { taskId: task.id, userId: assignee.id, assignedById: req.user.id || req.user._id }
        });
      }
      await writeTaskAudit(tx, req, "updated", changed, Object.keys(fields));
      if (assignee) await upsertAssignmentNotification(tx, changed, assignee, req.user);
      return changed;
    });
    return res.json({ task: presentTask(updated, req.user) });
  } catch (error) {
    return next(error);
  }
}

async function updateTaskStatus(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Task ID is invalid.");
    const body = requestObject(req.body);
    rejectUnknownFields(body, ["status"]);
    if (!TASK_STATUSES.includes(body.status)) {
      throw httpError(400, "Task status must be pending, in_progress, or completed. Overdue status is derived from the due date.");
    }
    const task = await prisma.task.findFirst({
      where: { AND: [{ id: req.params.id }, taskScopeForList(req.user)] },
      include: TASK_INCLUDE
    });
    if (!task) return res.status(404).json({ error: "Task not found." });
    if (!canChangeTaskStatus(req.user, task)) {
      return res.status(403).json({ error: "You may change status only for tasks assigned to you or in your authorized scope." });
    }
    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.task.update({
        where: { id: task.id },
        data: {
          status: body.status,
          completedAt: body.status === "completed" ? new Date() : null,
          updatedById: req.user.id || req.user._id
        },
        include: TASK_INCLUDE
      });
      await writeTaskAudit(tx, req, "status_changed", changed, task.status === body.status ? [] : ["status"]);
      return changed;
    });
    return res.json({ task: presentTask(updated, req.user) });
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Task ID is invalid.");
    const task = await prisma.task.findFirst({
      where: { AND: [{ id: req.params.id }, taskScopeForList(req.user)] }
    });
    if (!task) return res.status(404).json({ error: "Task not found." });
    if (!canDeleteTask(req.user, task)) {
      return res.status(403).json({ error: "You may delete only personal tasks or tasks in your authorized management scope." });
    }
    await prisma.$transaction(async (tx) => {
      await writeTaskAudit(tx, req, "deleted", task);
      await tx.task.delete({ where: { id: task.id } });
    });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createReminderNotifications,
  createTask,
  deleteTask,
  getTask,
  getTaskActivity,
  getTaskSummary,
  listAssignees,
  listTasks,
  presentTask,
  taskQueryFilter,
  updateTask,
  updateTaskStatus
};
