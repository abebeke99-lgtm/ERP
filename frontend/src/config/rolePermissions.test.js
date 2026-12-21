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

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("custom role navigation exposes only ERP modules with database read permissions", () => {
  const customRole = {
    role: { slug: "operations_team", name: "Operations Team" },
    permissions: ["inventory:read", "journal_entries:read", "inventory:create"]
  };
  const config = getRoleMenu(customRole);

  assert.ok(config.pages.some((item) => item.path === "/operations_team/modules/inventory"));
  assert.ok(config.pages.some((item) => item.path === "/operations_team/modules/journalEntries"));
  assert.equal(config.pages.some((item) => item.path.includes("customers")), false);
  assert.equal(config.pages.some((item) => item.label === "All Users"), false);
});

test("built-in ERP navigation hides pages removed from the database role permissions", () => {
  const financeUser = {
    role: { slug: "finance_accounting_officer" },
    permissions: ["accounting:read", "journal_entries:read"]
  };
  const visiblePages = getRoleMenu(financeUser).pages;

  assert.ok(visiblePages.some((item) => item.label === "Chart of Accounts"));
  assert.ok(visiblePages.some((item) => item.label === "Journal Entries"));
  assert.equal(visiblePages.some((item) => item.label === "Budgets"), false);
  assert.equal(visiblePages.some((item) => item.label === "Income"), false);
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("HR pending approvals opens the management leave workflow with the pending filter", () => {
  const page = roleMenus.hr_manager.pages.find((item) => item.label === "Pending Approvals");
  assert.equal(page.pageType, "leaveManagement");
  assert.equal(page.leaveAction, "pending");
});

test("HR leave types uses the dedicated leave-type view", () => {
  const page = roleMenus.hr_manager.pages.find((item) => item.label === "Leave Types");
  assert.equal(page.pageType, "leaveTypes");
});
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

test("inventory workflow navigation requires each endpoint's database read permission", () => {
  const storeUser = {
    role: { slug: "store_keeper" },
    permissions: [
      "goods_receiving:read",
      "goods_issues:read",
      "stock_transfers:read",
      "stock_adjustments:read",
      "stock_movements:read",
      "stock_valuation:read"
    ]
  };
  const pages = getRoleMenu(storeUser).pages;
  assert.ok(pages.some((item) => item.inventoryWorkflow === "receipts"));
  assert.ok(pages.some((item) => item.inventoryWorkflow === "transfers"));
  assert.ok(pages.some((item) => item.inventoryWorkflow === "valuation"));

  const customRole = {
    role: { slug: "returns_operator", name: "Returns Operator" },
    permissions: ["stock_returns:read"]
  };
  const customPages = getRoleMenu(customRole).pages;
  assert.ok(customPages.some((item) => item.pageType === "inventoryWorkflows" && item.inventoryWorkflow === "stock_returns"));
  assert.equal(customPages.some((item) => item.moduleSlug === "stockTransfers"), false);
});

test("custom roles get dedicated financial report workspaces only for assigned read permissions", () => {
  const customRole = {
    role: { slug: "finance_reader", name: "Finance Reader" },
    permissions: ["general_ledger:read", "financial_statements:read"]
  };
  const pages = getRoleMenu(customRole).pages;
  assert.ok(pages.some((item) => item.pageType === "financialReports" && item.financialReport === "ledger"));
  assert.ok(pages.some((item) => item.pageType === "financialReports" && item.financialReport === "balance-sheet"));
  assert.equal(pages.some((item) => item.financialReport === "periods"), false);
  const periodManagerPages = getRoleMenu({
    role: { slug: "period_manager", name: "Period Manager" },
    permissions: ["financial_periods:read"]
  }).pages;
  assert.ok(periodManagerPages.some((item) => item.pageType === "financialReports" && item.financialReport === "periods"));
  assert.equal(pages.some((item) => item.moduleSlug === "trialBalance"), false);
});
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
