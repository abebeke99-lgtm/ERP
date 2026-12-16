import test from "node:test";
import assert from "node:assert/strict";
import { getRoleMenu, roleMenus, flattenMenu } from "./menuConfig.js";
import { canAccess, getDashboardPath } from "./rolePermissions.js";

function userWithRole(slug) {
  return { role: { slug } };
}

test("each seeded role has a distinct dashboard and only its configured pages", () => {
  const dashboardPaths = new Set();
  for (const [role, config] of Object.entries(roleMenus)) {
    const user = userWithRole(role);
    assert.equal(getDashboardPath(user), config.dashboardPath);
    assert.equal(canAccess(user, config.dashboardPath), true, `${role} should access its dashboard`);
    dashboardPaths.add(config.dashboardPath);

    const pages = flattenMenu(config.items);
    assert.ok(pages.length > 1, `${role} should have navigation pages`);
    for (const item of pages) {
      assert.equal(canAccess(user, item.path), true, `${role} should access ${item.path}`);
    }
  }
  assert.equal(dashboardPaths.size, 8, "each role should have a unique dashboard route");
});

test("a role cannot access another role's dashboard or page", () => {
  assert.equal(canAccess(userWithRole("administrator"), roleMenus.administrator.dashboardPath), true);
  for (const role of [
    "finance_accounting_officer",
    "auditor",
    "hr_manager",
    "store_keeper",
    "procurement_officer",
    "sales_officer",
    "employee"
  ]) {
    assert.equal(canAccess(userWithRole(role), roleMenus.administrator.dashboardPath), false);
    assert.equal(canAccess(userWithRole(role), roleMenus.administrator.pages.find((page) => page.label === "All Users").path), false);
  }
});

test("employee navigation contains personal pages but no privileged administration pages", () => {
  const employee = roleMenus.employee.pages.map((item) => item.label);
  assert.ok(employee.includes("My Payslips"));
  assert.ok(employee.includes("Change Password"));
  assert.equal(employee.includes("All Users"), false);
});

test("configured role pages have unique paths and every role has profile access", () => {
  for (const [role, config] of Object.entries(roleMenus)) {
    const paths = config.pages.map((item) => item.path);
    assert.equal(new Set(paths).size, paths.length, `${role} page routes should not collide`);
    assert.ok(config.profilePath, `${role} should have a profile route`);
    assert.ok(config.pages.every((item) => item.path.startsWith(`/${config.prefix}/`)));
  }
});

test("each role has task management, calendar, deadline, completed, and notification pages", () => {
  for (const [role, config] of Object.entries(roleMenus)) {
    const labels = config.pages.map((item) => item.label);
    for (const label of ["My Tasks", "To-Do Management", "Task Calendar", "Upcoming Deadlines", "Completed Tasks", "Notifications"]) {
      assert.ok(labels.includes(label), `${role} should include ${label}`);
    }
    assert.ok(config.pages.some((item) => item.pageType === "taskManagement"));
    assert.ok(config.pages.some((item) => item.pageType === "taskCalendar"));
    assert.ok(config.pages.some((item) => item.pageType === "notifications"));
  }
});

test("cross-team task assignment tools appear only for administrator and HR manager roles", () => {
  for (const [role, config] of Object.entries(roleMenus)) {
    const hasAssignmentPage = config.pages.some((item) => item.label === "Task Assignment & Monitoring");
    assert.equal(hasAssignmentPage, ["administrator", "hr_manager"].includes(role));
  }
});

test("custom roles get a collision-free workspace menu without administrator pages", () => {
  const customRole = { role: { slug: "operations_team", name: "Operations Team" } };
  const config = getRoleMenu(customRole);

  assert.equal(config.dashboardPath, "/operations_team/dashboard");
  assert.equal(canAccess(customRole, config.dashboardPath), true);
  assert.equal(canAccess(customRole, roleMenus.administrator.dashboardPath), false);
  assert.equal(config.pages.some((item) => item.pageType === "taskManagement"), true);
  assert.equal(config.pages.some((item) => item.label === "All Users"), false);
});

test("HR pending approvals opens the management leave workflow with the pending filter", () => {
  const page = roleMenus.hr_manager.pages.find((item) => item.label === "Pending Approvals");
  assert.equal(page.pageType, "leaveManagement");
  assert.equal(page.leaveAction, "pending");
});

test("HR leave types uses the dedicated leave-type view", () => {
  const page = roleMenus.hr_manager.pages.find((item) => item.label === "Leave Types");
  assert.equal(page.pageType, "leaveTypes");
});
