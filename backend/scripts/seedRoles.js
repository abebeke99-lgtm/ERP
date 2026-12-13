const { assertDatabaseConfig } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");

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

async function seed() {
  assertDatabaseConfig();
  await connectDatabase();

  await prisma.$transaction(async (tx) => {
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
  });
  console.log(`Ensured ${roles.length} system roles and scoped task-management permission.`);
}

seed()
  .catch((error) => {
    console.error("Role seeding failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
