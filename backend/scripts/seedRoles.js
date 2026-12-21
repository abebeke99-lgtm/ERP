const { assertDatabaseConfig } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { modulePermissionRoles } = require("../src/routes/erp.routes");

const roles = [
  { name: "Administrator", slug: "administrator", description: "System configuration and user administration." },
  { name: "Finance/Accounting Officer", slug: "finance_accounting_officer", description: "Finance and accounting operations." },
  { name: "Auditor", slug: "auditor", description: "Read-only access for audit and compliance." },
  { name: "HR Manager", slug: "hr_manager", description: "Human resources and payroll operations." },
  { name: "Store Keeper", slug: "store_keeper", description: "Inventory and stock operations." },
  { name: "Procurement Officer", slug: "procurement_officer", description: "Supplier, purchase request, and purchase order operations." },
  { name: "Sales Officer", slug: "sales_officer", description: "Sales and customer operations." },
  { name: "Employee", slug: "employee", description: "Standard employee self-service access." }
];

async function seedRoles(prisma) {
  await prisma.$transaction(
    async (tx) => {
      for (const role of roles) {
        await tx.role.upsert({
          where: { slug: role.slug },
          create: { ...role, isSystem: true },
          update: {}
        });
      }

      const permissionResources = Object.keys(modulePermissionRoles);
      const permissionActions = [...new Set(
        Object.values(modulePermissionRoles).flatMap((permissions) => Object.keys(permissions))
      )];
      await tx.permission.createMany({
        data: Object.entries(modulePermissionRoles).flatMap(([resource, permissions]) =>
          Object.keys(permissions).map((action) => ({
            resource,
            action,
            description: `${resource.replaceAll("_", " ")} ${action} access.`
          }))
        ),
        skipDuplicates: true
      });
      const [modulePermissions, seededRoles] = await Promise.all([
        tx.permission.findMany({
          where: { resource: { in: permissionResources }, action: { in: permissionActions } },
          select: { id: true, resource: true, action: true }
        }),
        tx.role.findMany({ where: { slug: { in: roles.map(({ slug }) => slug) } }, select: { id: true, slug: true } })
      ]);
      const permissionIds = new Map(modulePermissions.map((permission) => [
        `${permission.resource}:${permission.action}`,
        permission.id
      ]));
      const roleIds = new Map(seededRoles.map((role) => [role.slug, role.id]));
      const moduleAssignments = [];
      for (const [resource, permissions] of Object.entries(modulePermissionRoles)) {
        for (const [action, roleSlugs] of Object.entries(permissions)) {
          const permissionId = permissionIds.get(`${resource}:${action}`);
          if (!permissionId) throw new Error(`Missing seeded permission ${resource}:${action}.`);
          for (const roleSlug of roleSlugs) {
            const roleId = roleIds.get(roleSlug);
            if (!roleId) throw new Error(`Missing seeded role ${roleSlug}.`);
            moduleAssignments.push({ roleId, permissionId });
          }
        }
      }
      await tx.rolePermission.createMany({ data: moduleAssignments, skipDuplicates: true });

      const taskManagementPermission = await tx.permission.upsert({
        where: { resource_action: { resource: "tasks", action: "manage" } },
        create: {
          resource: "tasks",
          action: "manage",
          description: "Manage and assign tasks within the user's authorized scope."
        },
        update: {}
      });
      const managers = await tx.role.findMany({
        where: { slug: { in: ["administrator", "hr_manager"] } },
        select: { id: true }
      });
      await tx.rolePermission.createMany({
        data: managers.map(({ id }) => ({ roleId: id, permissionId: taskManagementPermission.id })),
        skipDuplicates: true
      });

<<<<<<< HEAD
      const adminResources = ["admin_users", "admin_roles", "admin_permissions", "admin_departments", "admin_audit_logs"];
      const adminActions = ["read", "create", "update", "delete", "manage"];
      const adminPermissionRows = [];
      for (const resource of adminResources) {
        for (const action of adminActions) {
          if (resource === "admin_audit_logs" && !["read", "manage"].includes(action)) continue;
          adminPermissionRows.push({
            resource,
            action,
            description: `${resource.replaceAll("_", " ")} ${action} access.`
          });
        }
      }
      await tx.permission.createMany({ data: adminPermissionRows, skipDuplicates: true });
      const adminPermissions = await tx.permission.findMany({
        where: { resource: { in: adminResources } },
        select: { id: true }
      });
      const adminRole = typeof tx.role.findUnique === "function"
        ? await tx.role.findUnique({ where: { slug: "administrator" }, select: { id: true } })
        : null;
      if (adminRole) {
        await tx.rolePermission.createMany({
          data: adminPermissions.map(({ id }) => ({ roleId: adminRole.id, permissionId: id })),
          skipDuplicates: true
        });
      }

=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
      const leavePermissions = {};
      for (const action of ["read", "create", "update", "cancel", "approve"]) {
        leavePermissions[action] = await tx.permission.upsert({
          where: { resource_action: { resource: "leave_requests", action } },
          create: { resource: "leave_requests", action, description: `Manage leave request ${action} operations.` },
          update: {}
        });
      }
      const rolesWithLeave = await tx.role.findMany({
        where: { slug: { in: ["administrator", "hr_manager", "employee"] } },
        select: { id: true, slug: true }
      });
      const leaveAssignments = [];
      for (const role of rolesWithLeave) {
        const actions = role.slug === "employee"
          ? ["read", "create", "update", "cancel"]
          : role.slug === "hr_manager"
            ? ["read", "update", "cancel", "approve"]
            : ["read", "create", "update", "cancel", "approve"];
        for (const action of actions) {
          leaveAssignments.push({ roleId: role.id, permissionId: leavePermissions[action].id });
        }
      }
      await tx.rolePermission.createMany({ data: leaveAssignments, skipDuplicates: true });
    },
    { timeout: 20000 }
  );
}

async function seed() {
  assertDatabaseConfig();
  await connectDatabase();
<<<<<<< HEAD
  await seedRoles(prisma);
  console.log(`Ensured ${roles.length} system roles and ERP, task-management, and leave permissions.`);
=======
<<<<<<< HEAD

  await prisma.$transaction(
    async (tx) => {
      for (const role of roles) {
        await tx.role.upsert({
          where: { slug: role.slug },
          create: { ...role, isSystem: true },
          update: {}
        });
      }

      const taskManagementPermission = await tx.permission.upsert({
        where: { resource_action: { resource: "tasks", action: "manage" } },
        create: {
          resource: "tasks",
          action: "manage",
          description: "Manage and assign tasks within the user's authorized scope."
        },
        update: {}
      });
      const managers = await tx.role.findMany({
        where: { slug: { in: ["administrator", "hr_manager"] } },
        select: { id: true }
      });
      await tx.rolePermission.createMany({
        data: managers.map(({ id }) => ({ roleId: id, permissionId: taskManagementPermission.id })),
        skipDuplicates: true
      });

      const leavePermissions = {};
      for (const action of ["read", "create", "update", "cancel", "approve"]) {
        leavePermissions[action] = await tx.permission.upsert({
          where: { resource_action: { resource: "leave_requests", action } },
          create: { resource: "leave_requests", action, description: `Manage leave request ${action} operations.` },
          update: {}
        });
      }
      const rolesWithLeave = await tx.role.findMany({
        where: { slug: { in: ["administrator", "hr_manager", "employee"] } },
        select: { id: true, slug: true }
      });
      const leaveAssignments = [];
      for (const role of rolesWithLeave) {
        const actions = role.slug === "employee"
          ? ["read", "create", "update", "cancel"]
          : role.slug === "hr_manager"
            ? ["read", "update", "cancel", "approve"]
            : ["read", "create", "update", "cancel", "approve"];
        for (const action of actions) {
          leaveAssignments.push({ roleId: role.id, permissionId: leavePermissions[action].id });
        }
      }
      await tx.rolePermission.createMany({ data: leaveAssignments, skipDuplicates: true });
    },
    { timeout: 20000 }
  );
  console.log(`Ensured ${roles.length} system roles and scoped task-management permission.`);
=======
  await seedRoles(prisma);
  console.log(`Ensured ${roles.length} system roles and ERP, task-management, and leave permissions.`);
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
}

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error("Role seeding failed.", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDatabase();
    });
}

module.exports = { seedRoles };
