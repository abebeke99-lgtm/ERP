const { prisma } = require("../config/database");
const { hashPassword, isValidPassword, PASSWORD_POLICY_MESSAGE } = require("../services/passwordPolicy");

const USER_STATUSES = ["active", "invited", "suspended"];
const PERMISSION_ACTIONS = ["read", "create", "update", "delete", "approve", "close", "export", "manage"];
const RESERVED_ROLE_SLUGS = new Set([
  "admin", "administrator", "finance", "finance_accounting_officer", "auditor",
  "hr", "hr_manager", "store", "store_keeper", "procurement", "procurement_officer",
  "sales", "sales_officer", "employee", "about", "contact", "login", "register",
  "dashboard", "unauthorized", "api"
]);
<<<<<<< HEAD
async function resolveAssignableRole(id) {
  const role = await resolveRole(id);
  if (role.isActive === false) throw httpError(409, "An inactive role cannot be assigned to users.");
  return role;
}

=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const USER_INCLUDE = {
  role: { select: { id: true, name: true, slug: true } },
  department: { select: { id: true, name: true, code: true } }
};
const ROLE_INCLUDE = {
  permissions: { include: { permission: true } }
};
const DEPARTMENT_INCLUDE = {
  parent: { select: { id: true, name: true, code: true } },
  manager: { select: { id: true, firstName: true, lastName: true, username: true, email: true } }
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

function requestBody(body, allowedFields) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw httpError(400, "A JSON request body is required.");
  }
  const unknown = Object.keys(body).find((field) => !allowedFields.includes(field));
  if (unknown) throw httpError(400, `Unsupported field: ${unknown}.`);
  return body;
}

function requiredText(value, field, maximum) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
    throw httpError(400, `${field} is required and must be at most ${maximum} characters.`);
  }
  return value.trim();
}

function optionalText(value, field, maximum) {
  if (typeof value !== "string" || value.trim().length > maximum) {
    throw httpError(400, `${field} must be text with at most ${maximum} characters.`);
  }
  return value.trim();
}

function objectId(value, field) {
  if (!validId(value)) throw httpError(400, `${field} is invalid.`);
  return value;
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

function publicUser(user) {
  return {
    id: user.id,
    _id: user.id,
    username: user.username || "",
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email,
    status: user.status,
    role: user.role ? { id: user.role.id, _id: user.role.id, name: user.role.name, slug: user.role.slug } : null,
    department: user.department
      ? { id: user.department.id, _id: user.department.id, name: user.department.name, code: user.department.code }
      : null,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function presentPermission(permission) {
  return { ...permission, _id: permission.id };
}

function presentRole(role) {
  return {
    id: role.id,
    _id: role.id,
    name: role.name,
    slug: role.slug,
    description: role.description,
    isSystem: role.isSystem,
<<<<<<< HEAD
    isActive: role.isActive ?? true,
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    permissions: role.permissions.map((entry) => presentPermission(entry.permission))
  };
}

function presentDepartment(department) {
  return {
    ...department,
    _id: department.id,
    parentDepartment: department.parent ? { ...department.parent, _id: department.parent.id } : null,
    manager: department.manager ? { ...department.manager, _id: department.manager.id } : null
  };
}

function writeConflict(error, next) {
  if (error.code === "P2002") {
    return next(httpError(409, "A record with the same unique value already exists."));
  }
  if (error.code === "P2003") {
    return next(httpError(409, "This record is referenced by other records and cannot be changed or deleted."));
  }
  return next(error);
}

async function writeAudit(req, action, resource, resourceId, fields, tx) {
  await tx.auditLog.create({
    data: {
      actorId: req.user.id || req.user._id,
      actorRole: req.user.role?.slug || "administrator",
      action: `admin.${action}`,
      resource: `admin_${resource}`,
      resourceId,
      requestId: typeof req.get("x-request-id") === "string" ? req.get("x-request-id").slice(0, 100) : null,
      changes: fields.length ? { fields } : undefined
    }
  });
}

async function resolveRole(id) {
  const roleId = objectId(id, "Role ID");
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw httpError(404, "Role not found.");
  return role;
}

async function resolveDepartment(id, allowNull = true) {
  if ((id === null || id === "") && allowNull) return null;
  const departmentId = objectId(id, "Department ID");
  const department = await prisma.department.findFirst({ where: { id: departmentId, isActive: true } });
  if (!department) throw httpError(400, "Select an active department.");
  return department;
}

async function resolvePermissions(ids) {
  if (!Array.isArray(ids) || ids.length > 100) {
    throw httpError(400, "Permissions must be an array of at most 100 permission IDs.");
  }
  const uniqueIds = [...new Set(ids.map((id) => objectId(id, "Permission ID")))];
  const count = await prisma.permission.count({ where: { id: { in: uniqueIds } } });
  if (count !== uniqueIds.length) throw httpError(400, "One or more selected permissions do not exist.");
  return uniqueIds;
}

async function listUsers(req, res, next) {
  try {
    const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
    const limit = positiveInteger(req.query.limit, 20, 100);
    const sortBy = req.query.sortBy || "createdAt";
    if (!["createdAt", "email", "status", "lastLoginAt"].includes(sortBy)) {
      throw httpError(400, "User sort field is invalid.");
    }
    const sortOrder = req.query.sortOrder || "desc";
    if (!["asc", "desc"].includes(sortOrder)) throw httpError(400, "User sort order must be asc or desc.");

    const AND = [];
    if (req.query.status) {
      if (req.query.status === "inactive") AND.push({ status: { in: ["invited", "suspended"] } });
      else if (USER_STATUSES.includes(req.query.status)) AND.push({ status: req.query.status });
      else throw httpError(400, "User status filter is invalid.");
    }
    if (req.query.role) {
      const role = validId(req.query.role)
        ? await prisma.role.findUnique({ where: { id: req.query.role }, select: { id: true } })
        : await prisma.role.findUnique({ where: { slug: req.query.role }, select: { id: true } });
      if (!role) throw httpError(400, "User role filter is invalid.");
      AND.push({ roleId: role.id });
    }
    if (req.query.department) AND.push({ departmentId: objectId(req.query.department, "Department ID") });
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== "string" || req.query.q.length > 100) {
        throw httpError(400, "Search text must be at most 100 characters.");
      }
      const term = req.query.q.trim();
      if (term) {
        AND.push({
          OR: ["username", "firstName", "lastName", "email"].map((field) => ({
            [field]: { contains: term, mode: "insensitive" }
          }))
        });
      }
    }
    const where = AND.length ? { AND } : {};
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: USER_INCLUDE,
        orderBy: [{ [sortBy]: sortOrder }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.user.count({ where })
    ]);
    return res.json({
      users: users.map(publicUser),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return next(error);
  }
}

async function userSummary(_req, res, next) {
  try {
    const [total, active, invited, suspended] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: "active" } }),
      prisma.user.count({ where: { status: "invited" } }),
      prisma.user.count({ where: { status: "suspended" } })
    ]);
    return res.json({ total, active, invited, suspended });
  } catch (error) {
    return next(error);
  }
}

async function createUser(req, res, next) {
  try {
    const body = requestBody(req.body, [
      "username", "firstName", "lastName", "email", "password", "role", "department", "status"
    ]);
    const username = requiredText(body.username, "Username", 32).toLowerCase();
    if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)) {
      throw httpError(400, "Username must use 3–32 letters, numbers, underscores, or hyphens.");
    }
    const firstName = requiredText(body.firstName, "First name", 80);
    const lastName = requiredText(body.lastName, "Last name", 80);
    const email = requiredText(body.email, "Email", 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, "Enter a valid email address.");
    if (!isValidPassword(body.password)) {
      throw httpError(400, PASSWORD_POLICY_MESSAGE);
    }
<<<<<<< HEAD
    const role = await resolveAssignableRole(body.role);
=======
    const role = await resolveRole(body.role);
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    const department = body.department ? await resolveDepartment(body.department) : null;
    const status = body.status || "active";
    if (!USER_STATUSES.includes(status)) throw httpError(400, "User status must be active, invited, or suspended.");
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username, firstName, lastName, email,
          passwordHash: await hashPassword(body.password),
          roleId: role.id,
          departmentId: department?.id || null,
          status
        },
        include: USER_INCLUDE
      });
      await writeAudit(req, "user_created", "user", created.id, [
        "username", "firstName", "lastName", "email", "role", "department", "status"
      ], tx);
      return created;
    });
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function updateUser(req, res, next) {
  try {
    const id = objectId(req.params.id, "User ID");
    const body = requestBody(req.body, ["username", "firstName", "lastName", "email", "role", "department", "status"]);
    if (!Object.keys(body).length) throw httpError(400, "At least one user field is required.");
    const user = await prisma.user.findUnique({ where: { id }, include: USER_INCLUDE });
    if (!user) return res.status(404).json({ error: "User not found." });
<<<<<<< HEAD
    const isSelf = (req.user.id || req.user._id) === id;
    if (isSelf && Object.hasOwn(body, "role") && body.role !== user.roleId) {
      throw httpError(403, "You cannot change your own role.");
    }
    if (isSelf && Object.hasOwn(body, "status") && body.status !== "active") {
      throw httpError(403, "You cannot suspend or deactivate your own account.");
    }
=======
    if ((req.user.id || req.user._id) === id && Object.hasOwn(body, "role") && body.role !== user.roleId) {
      throw httpError(403, "You cannot change your own role.");
    }
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    const updates = {};
    if (Object.hasOwn(body, "username")) {
      const username = requiredText(body.username, "Username", 32).toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(username)) throw httpError(400, "Username format is invalid.");
      updates.username = username;
    }
    if (Object.hasOwn(body, "firstName")) updates.firstName = optionalText(body.firstName, "First name", 80);
    if (Object.hasOwn(body, "lastName")) updates.lastName = optionalText(body.lastName, "Last name", 80);
    if (Object.hasOwn(body, "email")) {
      const email = requiredText(body.email, "Email", 254).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, "Enter a valid email address.");
      updates.email = email;
    }
<<<<<<< HEAD
    if (Object.hasOwn(body, "role")) updates.roleId = (await resolveAssignableRole(body.role)).id;
=======
    if (Object.hasOwn(body, "role")) updates.roleId = (await resolveRole(body.role)).id;
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    if (Object.hasOwn(body, "department")) {
      const department = await resolveDepartment(body.department);
      updates.departmentId = department?.id || null;
    }
    if (Object.hasOwn(body, "status")) {
      if (!USER_STATUSES.includes(body.status)) throw httpError(400, "User status must be active, invited, or suspended.");
      updates.status = body.status;
    }
    const roleChanged = user.roleId !== (updates.roleId || user.roleId);
    const statusChanged = user.status !== (updates.status || user.status);
    const departmentChanged = Object.hasOwn(updates, "departmentId")
      && user.departmentId !== updates.departmentId;
    if (user.role.slug === "administrator" && user.status === "active"
      && (roleChanged || statusChanged) && (roleChanged || updates.status !== "active")) {
      const activeAdministrators = await prisma.user.count({
        where: { roleId: user.roleId, status: "active" }
      });
      if (activeAdministrators <= 1) throw httpError(409, "The last active administrator cannot be demoted or suspended.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.user.update({
        where: { id },
        data: {
          ...updates,
          ...(roleChanged || statusChanged || departmentChanged
            ? { tokenVersion: { increment: 1 } }
            : {})
        },
        include: USER_INCLUDE
      });
      await writeAudit(req, "user_updated", "user", id, Object.keys(updates), tx);
      return changed;
    });
    return res.json({ user: publicUser(updated) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function resetUserPassword(req, res, next) {
  try {
    const id = objectId(req.params.id, "User ID");
    const body = requestBody(req.body, ["password"]);
    if (!isValidPassword(body.password)) {
      throw httpError(400, PASSWORD_POLICY_MESSAGE);
    }
    if (!await prisma.user.findUnique({ where: { id }, select: { id: true } })) {
      return res.status(404).json({ error: "User not found." });
    }
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          passwordHash: await hashPassword(body.password),
          tokenVersion: { increment: 1 },
          mustChangePassword: true,
          failedLoginCount: 0,
          lockedUntil: null
        }
      });
      await tx.refreshSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() }
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id,
          actorRole: req.user.role?.slug || "administrator",
          action: "admin.user_password_reset",
          resource: "admin_user",
          resourceId: id,
          changes: { fields: ["password", "mustChangePassword", "sessions_revoked"] }
        }
      });
    });
    return res.status(204).end();
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function listRoles(_req, res, next) {
  try {
    const roles = await prisma.role.findMany({
      include: {
        ...ROLE_INCLUDE,
        _count: { select: { users: true } }
      },
      orderBy: { name: "asc" }
    });
    return res.json({
      roles: roles.map((role) => ({ ...presentRole(role), userCount: role._count.users }))
    });
  } catch (error) {
    return next(error);
  }
}

async function createRole(req, res, next) {
  try {
<<<<<<< HEAD
    const body = requestBody(req.body, ["name", "slug", "description", "permissions", "isActive"]);
=======
    const body = requestBody(req.body, ["name", "slug", "description", "permissions"]);
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    const name = requiredText(body.name, "Role name", 80);
    const slug = requiredText(body.slug, "Role slug", 40).toLowerCase();
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(slug)) {
      throw httpError(400, "Role slug must start with a letter and use 2–40 letters, numbers, or underscores.");
    }
    if (RESERVED_ROLE_SLUGS.has(slug)) throw httpError(409, "That role slug is reserved by an application route.");
    const description = body.description === undefined ? "" : optionalText(body.description, "Description", 300);
<<<<<<< HEAD
    if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
      throw httpError(400, "isActive must be true or false.");
    }
    const permissionIds = body.permissions === undefined ? [] : await resolvePermissions(body.permissions);
    const role = await prisma.$transaction(async (tx) => {
      const created = await tx.role.create({ data: { name, slug, description, isSystem: false, isActive: body.isActive ?? true } });
=======
    const permissionIds = body.permissions === undefined ? [] : await resolvePermissions(body.permissions);
    const role = await prisma.$transaction(async (tx) => {
      const created = await tx.role.create({ data: { name, slug, description, isSystem: false } });
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
      if (permissionIds.length) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId: created.id, permissionId }))
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id,
          actorRole: req.user.role?.slug || "administrator",
          action: "admin.role_created",
          resource: "admin_role",
          resourceId: created.id,
          changes: { fields: ["name", "slug", "description", "permissions"] }
        }
      });
      return tx.role.findUnique({ where: { id: created.id }, include: ROLE_INCLUDE });
    });
    return res.status(201).json({ role: presentRole(role) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function updateRole(req, res, next) {
  try {
    const id = objectId(req.params.id, "Role ID");
<<<<<<< HEAD
    const body = requestBody(req.body, ["name", "description", "permissions", "isActive"]);
=======
    const body = requestBody(req.body, ["name", "description", "permissions"]);
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    if (!Object.keys(body).length) throw httpError(400, "At least one role field is required.");
    const existing = await resolveRole(id);
    if (existing.id === (req.user.roleId || req.user.role?.id)
      && Object.hasOwn(body, "permissions")) {
      throw httpError(403, "You cannot change permissions on your own assigned role.");
    }
    const updates = {};
    if (Object.hasOwn(body, "name")) updates.name = requiredText(body.name, "Role name", 80);
<<<<<<< HEAD
    if (Object.hasOwn(body, "isActive")) {
      if (typeof body.isActive !== "boolean") throw httpError(400, "isActive must be true or false.");
      if (existing.isSystem && existing.slug === "administrator" && body.isActive === false) {
        throw httpError(403, "The Administrator system role cannot be deactivated.");
      }
      updates.isActive = body.isActive;
    }
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    if (Object.hasOwn(body, "description")) updates.description = optionalText(body.description, "Description", 300);
    const permissionIds = Object.hasOwn(body, "permissions") ? await resolvePermissions(body.permissions) : null;
    const role = await prisma.$transaction(async (tx) => {
      await tx.role.update({ where: { id: existing.id }, data: updates });
      if (permissionIds) {
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        if (permissionIds.length) {
          await tx.rolePermission.createMany({
            data: permissionIds.map((permissionId) => ({ roleId: id, permissionId }))
          });
        }
      }
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id,
          actorRole: req.user.role?.slug || "administrator",
          action: "admin.role_updated",
          resource: "admin_role",
          resourceId: id,
          changes: { fields: Object.keys(body) }
        }
      });
      return tx.role.findUnique({ where: { id }, include: ROLE_INCLUDE });
    });
    return res.json({ role: presentRole(role) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function deleteRole(req, res, next) {
  try {
    const role = await resolveRole(req.params.id);
    if (role.isSystem) throw httpError(403, "System roles cannot be deleted.");
    if (await prisma.user.count({ where: { roleId: role.id } })) {
      throw httpError(409, "A role assigned to users cannot be deleted.");
    }
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id, actorRole: req.user.role?.slug || "administrator",
          action: "admin.role_deleted", resource: "admin_role", resourceId: role.id
        }
      });
      await tx.role.delete({ where: { id: role.id } });
    });
    return res.status(204).end();
  } catch (error) {
    return writeConflict(error, next);
  }
}

<<<<<<< HEAD
async function listRoleHistory(req, res, next) {
  try {
    const role = await resolveRole(req.params.id);
    const entries = await prisma.auditLog.findMany({
      where: { resource: "admin_role", resourceId: role.id },
      include: { actor: { select: { id: true, firstName: true, lastName: true, username: true, email: true } } },
      orderBy: { occurredAt: "desc" },
      take: 100
    });
    return res.json({ history: entries });
  } catch (error) {
    return next(error);
  }
}

async function listUserHistory(req, res, next) {
  try {
    const userId = objectId(req.params.id, "User ID");
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) return res.status(404).json({ error: "User not found." });
    const entries = await prisma.auditLog.findMany({
      where: { resource: "admin_user", resourceId: userId },
      include: { actor: { select: { id: true, firstName: true, lastName: true, username: true, email: true } } },
      orderBy: { occurredAt: "desc" },
      take: 100
    });
    return res.json({ history: entries });
  } catch (error) {
    return next(error);
  }
}

async function listAuditLogs(req, res, next) {
  try {
    const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
    const limit = positiveInteger(req.query.limit, 20, 100);
    const AND = [];
    if (req.query.resource !== undefined) AND.push({ resource: requiredText(req.query.resource, "Resource", 80) });
    if (req.query.action !== undefined) AND.push({ action: requiredText(req.query.action, "Action", 120) });
    if (req.query.actorId !== undefined) AND.push({ actorId: objectId(req.query.actorId, "Actor ID") });
    if (req.query.actorRole !== undefined) AND.push({ actorRole: requiredText(req.query.actorRole, "Actor role", 80) });
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== "string" || req.query.q.length > 100) throw httpError(400, "Search text must be at most 100 characters.");
      const term = req.query.q.trim();
      if (term) {
        AND.push({ OR: [
          { action: { contains: term, mode: "insensitive" } },
          { resource: { contains: term, mode: "insensitive" } },
          { actorRole: { contains: term, mode: "insensitive" } },
          { resourceId: { contains: term, mode: "insensitive" } }
        ] });
      }
    }
    const where = AND.length ? { AND } : {};
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: { actor: { select: { id: true, firstName: true, lastName: true, username: true, email: true, role: { select: { name: true, slug: true } } } } },
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.auditLog.count({ where })
    ]);
    return res.json({
      logs: logs.map((log) => ({
        ...log,
        _id: log.id,
        actor: log.actor ? { ...log.actor, _id: log.actor.id, name: [log.actor.firstName, log.actor.lastName].filter(Boolean).join(" ") || log.actor.username || log.actor.email } : null
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return next(error);
  }
}

=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
async function listPermissions(_req, res, next) {
  try {
    const permissions = await prisma.permission.findMany({ orderBy: [{ resource: "asc" }, { action: "asc" }] });
    return res.json({ permissions: permissions.map(presentPermission) });
  } catch (error) {
    return next(error);
  }
}

async function createPermission(req, res, next) {
  try {
    const body = requestBody(req.body, ["resource", "action", "description"]);
    const resource = requiredText(body.resource, "Resource", 80).toLowerCase();
    if (!/^[a-z][a-z0-9_]*$/.test(resource)) {
      throw httpError(400, "Resource must start with a letter and use letters, numbers, or underscores.");
    }
    if (!PERMISSION_ACTIONS.includes(body.action)) throw httpError(400, "Permission action is invalid.");
    const description = body.description === undefined ? "" : optionalText(body.description, "Description", 300);
    const permission = await prisma.$transaction(async (tx) => {
      const created = await tx.permission.create({ data: { resource, action: body.action, description } });
      await writeAudit(req, "permission_created", "permission", created.id, [
        "resource", "action", "description"
      ], tx);
      return created;
    });
    return res.status(201).json({ permission: presentPermission(permission) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function updatePermission(req, res, next) {
  try {
    const id = objectId(req.params.id, "Permission ID");
    const body = requestBody(req.body, ["description"]);
    if (!Object.hasOwn(body, "description")) throw httpError(400, "Permission description is required.");
    const permission = await prisma.$transaction(async (tx) => {
      const updated = await tx.permission.update({
        where: { id },
        data: { description: optionalText(body.description, "Description", 300) }
      }).catch((error) => error.code === "P2025" ? null : Promise.reject(error));
      if (!updated) return null;
      await writeAudit(req, "permission_updated", "permission", updated.id, ["description"], tx);
      return updated;
    });
    if (!permission) return res.status(404).json({ error: "Permission not found." });
    return res.json({ permission: presentPermission(permission) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function deletePermission(req, res, next) {
  try {
    const id = objectId(req.params.id, "Permission ID");
    const permission = await prisma.permission.findUnique({ where: { id } });
    if (!permission) return res.status(404).json({ error: "Permission not found." });
    if (await prisma.rolePermission.count({ where: { permissionId: id } })) {
      throw httpError(409, "A permission assigned to a role cannot be deleted.");
    }
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id, actorRole: req.user.role?.slug || "administrator",
          action: "admin.permission_deleted", resource: "admin_permission", resourceId: id
        }
      });
      await tx.permission.delete({ where: { id } });
    });
    return res.status(204).end();
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function validateDepartmentReferences(parentDepartmentId, managerId, currentId = null) {
  if (parentDepartmentId) {
    const parentId = objectId(parentDepartmentId, "Parent department ID");
    if (parentId === currentId) throw httpError(400, "A department cannot be its own parent.");
    let parent = await prisma.department.findUnique({
      where: { id: parentId }, select: { id: true, parentDepartmentId: true }
    });
    if (!parent) throw httpError(400, "Select an existing parent department.");
    const visited = new Set();
    while (parent) {
      if (parent.id === currentId) throw httpError(400, "Department hierarchy cannot contain a cycle.");
      if (visited.has(parent.id)) throw httpError(409, "The existing department hierarchy contains a cycle.");
      visited.add(parent.id);
      parent = parent.parentDepartmentId
        ? await prisma.department.findUnique({
          where: { id: parent.parentDepartmentId },
          select: { id: true, parentDepartmentId: true }
        })
        : null;
    }
  }
  if (managerId) {
    const id = objectId(managerId, "Department manager ID");
    if (!await prisma.user.findFirst({ where: { id, status: "active" }, select: { id: true } })) {
      throw httpError(400, "Department manager must be an active user.");
    }
  }
}

async function listDepartments(req, res, next) {
  try {
    const page = positiveInteger(req.query.page, 1, Number.MAX_SAFE_INTEGER);
    const limit = positiveInteger(req.query.limit, 50, 100);
    const AND = [];
    if (req.query.isActive !== undefined) {
      if (!["true", "false"].includes(req.query.isActive)) throw httpError(400, "isActive must be true or false.");
      AND.push({ isActive: req.query.isActive === "true" });
    }
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== "string" || req.query.q.length > 100) {
        throw httpError(400, "Search text must be at most 100 characters.");
      }
      const term = req.query.q.trim();
      if (term) {
        AND.push({ OR: [
          { name: { contains: term, mode: "insensitive" } },
          { code: { contains: term, mode: "insensitive" } }
        ] });
      }
    }
    const where = AND.length ? { AND } : {};
    const [departments, total] = await Promise.all([
      prisma.department.findMany({
        where,
        include: DEPARTMENT_INCLUDE,
        orderBy: { name: "asc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.department.count({ where })
    ]);
    return res.json({
      departments: departments.map(presentDepartment),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return next(error);
  }
}

async function createDepartment(req, res, next) {
  try {
    const body = requestBody(req.body, ["name", "code", "description", "parentDepartment", "manager", "isActive"]);
    const name = requiredText(body.name, "Department name", 120);
    const code = requiredText(body.code, "Department code", 20).toUpperCase();
    if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
      throw httpError(400, "Department code must contain 2–20 letters, numbers, underscores, or hyphens.");
    }
    const description = body.description === undefined ? "" : optionalText(body.description, "Description", 500);
    const parentDepartmentId = body.parentDepartment || null;
    const managerId = body.manager || null;
    if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
      throw httpError(400, "isActive must be true or false.");
    }
    await validateDepartmentReferences(parentDepartmentId, managerId);
    const department = await prisma.$transaction(async (tx) => {
      const created = await tx.department.create({
        data: {
          name, code, description, parentDepartmentId, managerId,
          isActive: body.isActive !== false
        }
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id, actorRole: req.user.role?.slug || "administrator",
          action: "admin.department_created", resource: "admin_department", resourceId: created.id,
          changes: { fields: ["name", "code", "parentDepartment", "manager", "isActive"] }
        }
      });
      return tx.department.findUnique({ where: { id: created.id }, include: DEPARTMENT_INCLUDE });
    });
    return res.status(201).json({ department: presentDepartment(department) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function updateDepartment(req, res, next) {
  try {
    const id = objectId(req.params.id, "Department ID");
    const body = requestBody(req.body, ["name", "code", "description", "parentDepartment", "manager", "isActive"]);
    if (!Object.keys(body).length) throw httpError(400, "At least one department field is required.");
    const current = await prisma.department.findUnique({ where: { id } });
    if (!current) return res.status(404).json({ error: "Department not found." });
    const data = {};
    if (Object.hasOwn(body, "name")) data.name = requiredText(body.name, "Department name", 120);
    if (Object.hasOwn(body, "code")) {
      data.code = requiredText(body.code, "Department code", 20).toUpperCase();
      if (!/^[A-Z0-9_-]{2,20}$/.test(data.code)) throw httpError(400, "Department code format is invalid.");
    }
    if (Object.hasOwn(body, "description")) data.description = optionalText(body.description, "Description", 500);
    if (Object.hasOwn(body, "parentDepartment")) data.parentDepartmentId = body.parentDepartment || null;
    if (Object.hasOwn(body, "manager")) data.managerId = body.manager || null;
    if (Object.hasOwn(body, "isActive")) {
      if (typeof body.isActive !== "boolean") throw httpError(400, "isActive must be true or false.");
      data.isActive = body.isActive;
    }
    await validateDepartmentReferences(
      data.parentDepartmentId ?? current.parentDepartmentId,
      data.managerId ?? current.managerId,
      id
    );
    const department = await prisma.$transaction(async (tx) => {
      const updated = await tx.department.update({ where: { id }, data });
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id, actorRole: req.user.role?.slug || "administrator",
          action: "admin.department_updated", resource: "admin_department", resourceId: id,
          changes: { fields: Object.keys(body) }
        }
      });
      return tx.department.findUnique({ where: { id: updated.id }, include: DEPARTMENT_INCLUDE });
    });
    return res.json({ department: presentDepartment(department) });
  } catch (error) {
    return writeConflict(error, next);
  }
}

async function deleteDepartment(req, res, next) {
  try {
    const id = objectId(req.params.id, "Department ID");
    const department = await prisma.department.findUnique({ where: { id } });
    if (!department) return res.status(404).json({ error: "Department not found." });
    const usage = await Promise.all([
      prisma.user.count({ where: { departmentId: id } }),
      prisma.employee.count({ where: { departmentId: id } }),
      prisma.department.count({ where: { parentDepartmentId: id } }),
      prisma.budget.count({ where: { departmentId: id } }),
      prisma.expense.count({ where: { departmentId: id } }),
      prisma.purchaseRequest.count({ where: { departmentId: id } }),
      prisma.task.count({ where: { departmentId: id } })
    ]);
    if (usage.some(Boolean)) {
      throw httpError(409, "A department referenced by users, records, child departments, or tasks cannot be deleted.");
    }
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          actorId: req.user.id || req.user._id, actorRole: req.user.role?.slug || "administrator",
          action: "admin.department_deleted", resource: "admin_department", resourceId: id
        }
      });
      await tx.department.delete({ where: { id } });
    });
    return res.status(204).end();
  } catch (error) {
    return writeConflict(error, next);
  }
}

module.exports = {
  createDepartment,
  createPermission,
  createRole,
  createUser,
  deleteDepartment,
  deletePermission,
  deleteRole,
<<<<<<< HEAD
  listAuditLogs,
  listDepartments,
  listPermissions,
  listRoleHistory,
  listRoles,
  listUserHistory,
=======
  listDepartments,
  listPermissions,
  listRoles,
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  listUsers,
  resetUserPassword,
  updateDepartment,
  updatePermission,
  updateRole,
  updateUser,
  userSummary
};
