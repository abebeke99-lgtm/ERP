const { prisma } = require("../config/database");

function httpError(status, message) { const error = new Error(message); error.status = status; return error; }
function validId(value) { return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
const VALID_STATUSES = ["pending", "approved", "rejected", "cancelled"];

function calendarDays(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (!Number.isFinite(start.valueOf()) || !Number.isFinite(end.valueOf()) || end < start) return null;
  return Math.floor((end - start) / 86400000) + 1;
}

async function employeeForUser(userId) {
  return prisma.employee.findFirst({ where: { OR: [{ userId }, { user: { id: userId } }] } });
}

function leaveInclude() {
  return {
    leaveType: true,
    employee: { include: { department: true, user: { select: { id: true, username: true, firstName: true, lastName: true, email: true } } } },
    requester: { select: { id: true, username: true, firstName: true, lastName: true, email: true } },
    reviewedBy: { select: { id: true, username: true, firstName: true, lastName: true, email: true } }
  };
}

function presentLeave(request) {
  const start = new Date(request.startDate);
  const end = new Date(request.endDate);
  return {
    ...request,
    totalDays: Math.floor((end - start) / 86400000) + 1
  };
}

function pagination(req) {
  const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || "20", 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function whereForScope(req) {
  const { search, status, leaveTypeId } = req.query;
  const where = {};
  if (status) {
    if (!VALID_STATUSES.includes(String(status))) throw httpError(400, "Leave status filter is invalid.");
    where.status = String(status);
  }
  if (leaveTypeId) {
    if (!validId(String(leaveTypeId))) throw httpError(400, "Leave type ID is invalid.");
    where.leaveTypeId = String(leaveTypeId);
  }
  if (search) {
    const text = String(search).trim();
    if (text.length > 100) throw httpError(400, "Search text must be at most 100 characters.");
    if (text) {
      where.OR = [
        { reason: { contains: text, mode: "insensitive" } },
        { leaveType: { name: { contains: text, mode: "insensitive" } } },
        { employee: { employeeNumber: { contains: text, mode: "insensitive" } } }
      ];
    }
  }
  if (req.query.startDate) {
    const date = new Date(`${req.query.startDate}T00:00:00Z`);
    if (!Number.isFinite(date.valueOf())) throw httpError(400, "Start date filter is invalid.");
    where.startDate = { gte: date };
  }
  if (req.query.endDate) {
    const date = new Date(`${req.query.endDate}T00:00:00Z`);
    if (!Number.isFinite(date.valueOf())) throw httpError(400, "End date filter is invalid.");
    where.endDate = { lte: date };
  }
  return where;
}

async function getLeaveTypes(req, res, next) {
  try { res.json({ leaveTypes: await prisma.leaveType.findMany({ orderBy: { name: "asc" } }) }); }
  catch (error) { next(error); }
}

async function getMyLeaveRequests(req, res, next) {
  try {
    const employee = await employeeForUser(req.user.id);
    if (!employee) return res.status(400).json({ error: "No employee profile is linked to this account." });
    const { page, limit, skip } = pagination(req);
    const where = { ...whereForScope(req), employeeId: employee.id };
    const [items, total] = await Promise.all([
      prisma.leaveRequest.findMany({ where, include: leaveInclude(), skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.leaveRequest.count({ where })
    ]);
    const counts = await prisma.leaveRequest.groupBy({ by: ["status"], where: { employeeId: employee.id }, _count: { _all: true } });
    const summary = { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 };
    for (const row of counts) { summary[row.status] = row._count._all; summary.total += row._count._all; }
    res.json({ items: items.map(presentLeave), summary, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function listLeaveRequests(req, res, next) {
  try {
    const role = req.user.role?.slug;
    if (!["administrator", "hr_manager"].includes(role)) throw httpError(403, "You do not have permission to manage leave requests.");
    const { page, limit, skip } = pagination(req);
    const where = whereForScope(req);
    if (role === "hr_manager" && req.user.departmentId) {
      where.employee = { departmentId: req.user.departmentId };
    }
    const [items, total] = await Promise.all([
      prisma.leaveRequest.findMany({ where, include: leaveInclude(), skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.leaveRequest.count({ where })
    ]);
    res.json({ items: items.map(presentLeave), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function getLeaveRequest(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Leave request ID is invalid.");
    const request = await prisma.leaveRequest.findUnique({ where: { id: req.params.id }, include: leaveInclude() });
    if (!request) throw httpError(404, "Leave request not found.");
    const role = req.user.role?.slug;
    if (role === "employee" && request.requesterId !== req.user.id) throw httpError(403, "You can only view your own leave requests.");
    if (role === "hr_manager" && req.user.departmentId && request.employee.departmentId !== req.user.departmentId) throw httpError(403, "This leave request is outside your authorized department scope.");
    if (!["administrator", "hr_manager", "employee"].includes(role)) throw httpError(403, "You do not have permission to view leave requests.");
    res.json({ item: presentLeave(request) });
  } catch (error) { next(error); }
}

async function createLeaveRequest(req, res, next) {
  try {
    const body = req.body || {};
    const leaveTypeId = typeof body.leaveTypeId === "string" ? body.leaveTypeId : "";
    const startDate = typeof body.startDate === "string" ? body.startDate : "";
    const endDate = typeof body.endDate === "string" ? body.endDate : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    const supportingDocumentUrl = typeof body.supportingDocumentUrl === "string" ? body.supportingDocumentUrl.trim() : "";
    if (!validId(leaveTypeId)) throw httpError(400, "Select a valid leave type.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) throw httpError(400, "Start and end dates must use YYYY-MM-DD format.");
    const totalDays = calendarDays(startDate, endDate);
    if (!totalDays) throw httpError(400, "End date must be on or after start date.");
    if (reason.length < 5 || reason.length > 1000) throw httpError(400, "Reason must be between 5 and 1000 characters.");
    if (supportingDocumentUrl && supportingDocumentUrl.length > 1000) throw httpError(400, "Supporting document URL is too long.");
    const employee = await employeeForUser(req.user.id);
    if (!employee) throw httpError(400, "No employee profile is linked to this account.");
    const leaveType = await prisma.leaveType.findUnique({ where: { id: leaveTypeId } });
    if (!leaveType) throw httpError(400, "The selected leave type does not exist.");
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.leaveRequest.create({
        data: { employeeId: employee.id, leaveTypeId, requesterId: req.user.id, startDate: new Date(`${startDate}T00:00:00Z`), endDate: new Date(`${endDate}T00:00:00Z`), reason, supportingDocumentUrl: supportingDocumentUrl || null, status: "pending" },
        include: leaveInclude()
      });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: "leave.request_create", resource: "leave_request", resourceId: created.id } });
      return created;
    });
    res.status(201).json({ item: presentLeave(item) });
  } catch (error) {
    if (error.code === "P2002") return next(httpError(409, "A duplicate leave request already exists."));
    next(error);
  }
}

async function updateLeaveRequest(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Leave request ID is invalid.");
    const current = await prisma.leaveRequest.findUnique({ where: { id: req.params.id } });
    if (!current) throw httpError(404, "Leave request not found.");
    if (req.user.role?.slug !== "administrator" && current.requesterId !== req.user.id) throw httpError(403, "You can only update your own leave requests.");
    if (current.status !== "pending") throw httpError(409, "Only pending leave requests can be updated.");
    const body = req.body || {};
    const data = {};
    if (body.leaveTypeId !== undefined) { if (!validId(body.leaveTypeId)) throw httpError(400, "Select a valid leave type."); data.leaveTypeId = body.leaveTypeId; }
    let startDate = body.startDate !== undefined ? body.startDate : current.startDate.toISOString().slice(0, 10);
    let endDate = body.endDate !== undefined ? body.endDate : current.endDate.toISOString().slice(0, 10);
    if (body.startDate !== undefined || body.endDate !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) throw httpError(400, "Start and end dates must use YYYY-MM-DD format.");
      if (!calendarDays(startDate, endDate)) throw httpError(400, "End date must be on or after start date.");
      data.startDate = new Date(`${startDate}T00:00:00Z`); data.endDate = new Date(`${endDate}T00:00:00Z`);
    }
    if (body.reason !== undefined) { const reason = String(body.reason).trim(); if (reason.length < 5 || reason.length > 1000) throw httpError(400, "Reason must be between 5 and 1000 characters."); data.reason = reason; }
    if (body.supportingDocumentUrl !== undefined) { const url = String(body.supportingDocumentUrl).trim(); if (url.length > 1000) throw httpError(400, "Supporting document URL is too long."); data.supportingDocumentUrl = url || null; }
    if (Object.keys(data).length === 0) throw httpError(400, "At least one leave field is required.");
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({ where: { id: current.id }, data, include: leaveInclude() });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: "leave.request_update", resource: "leave_request", resourceId: current.id } });
      return updated;
    });
    res.json({ item: presentLeave(item) });
  } catch (error) { next(error); }
}

async function cancelLeaveRequest(req, res, next) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Leave request ID is invalid.");
    const current = await prisma.leaveRequest.findUnique({ where: { id: req.params.id } });
    if (!current) throw httpError(404, "Leave request not found.");
    if (req.user.role?.slug !== "administrator" && current.requesterId !== req.user.id) throw httpError(403, "You can only cancel your own leave requests.");
    if (current.status !== "pending") throw httpError(409, "Only pending leave requests can be cancelled.");
    const item = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.leaveRequest.update({ where: { id: current.id }, data: { status: "cancelled", cancelledAt: new Date() }, include: leaveInclude() });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: "leave.request_cancel", resource: "leave_request", resourceId: current.id } });
      return cancelled;
    });
    res.json({ item: presentLeave(item) });
  } catch (error) { next(error); }
}

async function decideLeaveRequest(req, res, decision) {
  try {
    if (!validId(req.params.id)) throw httpError(400, "Leave request ID is invalid.");
    const current = await prisma.leaveRequest.findUnique({ where: { id: req.params.id }, include: { employee: true } });
    if (!current) throw httpError(404, "Leave request not found.");
    if (req.user.role?.slug === "hr_manager" && req.user.departmentId && current.employee.departmentId !== req.user.departmentId) throw httpError(403, "This leave request is outside your authorized department scope.");
    if (current.status !== "pending") throw httpError(409, "Only pending leave requests can be decided.");
    const remarks = typeof req.body?.remarks === "string" ? req.body.remarks.trim().slice(0, 1000) : null;
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({ where: { id: current.id }, data: { status: decision, reviewedById: req.user.id, reviewedAt: new Date(), reviewRemarks: remarks }, include: leaveInclude() });
      await tx.auditLog.create({ data: { actorId: req.user.id, actorRole: req.user.role?.slug, action: `leave.request_${decision}`, resource: "leave_request", resourceId: current.id, changes: { remarks } } });
      return updated;
    });
    res.json({ item: presentLeave(item) });
  } catch (error) { next(error); }
}

async function approveLeaveRequest(req, res, next) { return decideLeaveRequest(req, res, "approved").catch(next); }
async function rejectLeaveRequest(req, res, next) { return decideLeaveRequest(req, res, "rejected").catch(next); }

module.exports = { getLeaveTypes, getMyLeaveRequests, listLeaveRequests, getLeaveRequest, createLeaveRequest, updateLeaveRequest, cancelLeaveRequest, approveLeaveRequest, rejectLeaveRequest };
