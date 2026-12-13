const test = require("node:test");
const assert = require("node:assert/strict");
const { taskQueryFilter } = require("../src/controllers/task.controller");
const { disconnectDatabase } = require("../src/config/database");
const {
  canAssignTo,
  canChangeTaskStatus,
  canDeleteTask,
  canManageTask,
  canViewTask
} = require("../src/services/taskAuthorization");

const employeeId = "11111111-1111-4111-8111-111111111111";
const managerId = "22222222-2222-4222-8222-222222222222";
const departmentId = "33333333-3333-4333-8333-333333333333";
const otherDepartmentId = "44444444-4444-4444-8444-444444444444";

function user(id, slug, department, permissions = []) {
  return { id, _id: id, role: { slug, permissions }, department };
}

test("employees can see and update status on their tasks, but cannot edit or delete assigned tasks", () => {
  const employee = user(employeeId, "employee", departmentId);
  const assignedTask = {
    createdById: managerId,
    assignedToId: employeeId,
    departmentId
  };
  assert.equal(canViewTask(employee, assignedTask), true);
  assert.equal(canChangeTaskStatus(employee, assignedTask), true);
  assert.equal(canManageTask(employee, assignedTask), false);
  assert.equal(canDeleteTask(employee, assignedTask), false);
  assert.equal(canAssignTo(employee, managerId), false);
});

test("HR managers can assign and manage tasks only in their department", () => {
  const manager = user(managerId, "hr_manager", departmentId, [
    { resource: "tasks", action: "manage" }
  ]);
  const sameDepartmentTask = { createdById: employeeId, departmentId };
  const otherDepartmentTask = { createdById: employeeId, departmentId: otherDepartmentId };
  assert.equal(canAssignTo(manager, { id: employeeId, departmentId }), true);
  assert.equal(canAssignTo(manager, { id: employeeId, departmentId: otherDepartmentId }), false);
  assert.equal(canManageTask(manager, sameDepartmentTask), true);
  assert.equal(canManageTask(manager, otherDepartmentTask), false);
});

test("administrators can manage tasks across departments", () => {
  const administrator = user("55555555-5555-4555-8555-555555555555", "administrator", null);
  const task = { departmentId: otherDepartmentId };
  assert.equal(canViewTask(administrator, task), true);
  assert.equal(canManageTask(administrator, task), true);
  assert.equal(canDeleteTask(administrator, task), true);
});

test("auditors can read visible tasks but remain read-only", () => {
  const auditor = user(managerId, "auditor", departmentId);
  const assignedTask = { createdById: employeeId, assignedToId: managerId, departmentId };
  assert.equal(canViewTask(auditor, assignedTask), true);
  assert.equal(canChangeTaskStatus(auditor, assignedTask), false);
  assert.equal(canManageTask(auditor, assignedTask), false);
  assert.equal(canDeleteTask(auditor, assignedTask), false);
});

test("calendar queries translate to relational filters and preserve task scope", () => {
  const employee = user(employeeId, "employee", departmentId);
  const from = "2026-02-01T00:00:00.000Z";
  const to = "2026-02-07T23:59:59.999Z";
  const where = taskQueryFilter(employee, { from, to });
  assert.deepEqual(where, {
    AND: [
      { OR: [{ createdById: employeeId }, { assignedToId: employeeId }] },
      {
        startDate: { lte: new Date(to) },
        OR: [
          { dueDate: null, startDate: { gte: new Date(from) } },
          { dueDate: { gte: new Date(from) } }
        ]
      }
    ]
  });
});

test("calendar queries reject incomplete, reversed, and excessively long date ranges", () => {
  const employee = user(employeeId, "employee", departmentId);
  assert.throws(() => taskQueryFilter(employee, { from: "2026-02-01T00:00:00.000Z" }), {
    status: 400,
    message: "Calendar date range requires both from and to values."
  });
  assert.throws(() => taskQueryFilter(employee, {
    from: "2026-02-02T00:00:00.000Z",
    to: "2026-02-01T00:00:00.000Z"
  }), { status: 400, message: "Calendar start must be on or before calendar end." });
  assert.throws(() => taskQueryFilter(employee, {
    from: "2026-01-01T00:00:00.000Z",
    to: "2026-04-01T00:00:00.000Z"
  }), { status: 400, message: "Calendar date range cannot exceed 62 days." });
  assert.throws(() => taskQueryFilter(employee, {
    from: "invalid date",
    to: "2026-02-01T00:00:00.000Z"
  }), { status: 400, message: "Calendar start must be a valid date string." });
});

test("My Tasks limits department managers to tasks they created or received", () => {
  const manager = user(managerId, "hr_manager", departmentId, [
    { resource: "tasks", action: "manage" }
  ]);
  assert.deepEqual(taskQueryFilter(manager, { view: "mine" }), {
    AND: [
      {
        OR: [
          { createdById: managerId },
          { assignedToId: managerId },
          { departmentId }
        ]
      },
      { OR: [{ createdById: managerId }, { assignedToId: managerId }] }
    ]
  });
  assert.throws(() => taskQueryFilter(manager, { view: "other" }), {
    status: 400,
    message: "Task view must be mine or all."
  });
});

test("task filters validate status, sort-compatible priority and search lengths", () => {
  const employee = user(employeeId, "employee", departmentId);
  assert.throws(() => taskQueryFilter(employee, { status: "unrecognized" }), {
    status: 400,
    message: "Task status filter is invalid."
  });
  assert.throws(() => taskQueryFilter(employee, { priority: "critical" }), {
    status: 400,
    message: "Task priority filter is invalid."
  });
  assert.throws(() => taskQueryFilter(employee, { q: "x".repeat(101) }), {
    status: 400,
    message: "Task search text must be at most 100 characters."
  });
});

test.after(async () => {
  await disconnectDatabase();
});
