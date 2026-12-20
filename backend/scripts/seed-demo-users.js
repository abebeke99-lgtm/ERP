// Development helper: creates (or resets) one demo account per role.
//   username: admin  password: admin1234   (Administrator)
// Other accounts use the same password unless SMART_ERP_DEMO_PASSWORD is set.
// Refuses to run in production. Run `npm run seed:roles` first.
const { assertDatabaseConfig, config } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { hashPassword, isValidPassword, PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");

const PASSWORD = process.env.SMART_ERP_DEMO_PASSWORD || "admin1234";

const DEMO_USERS = [
  { username: "admin", role: "administrator", first: "System", last: "Administrator", job: "System Administrator" },
  { username: "finance", role: "finance_accounting_officer", first: "Fiker", last: "Finance", job: "Finance Officer" },
  { username: "auditor", role: "auditor", first: "Abebe", last: "Auditor", job: "Internal Auditor" },
  { username: "hr", role: "hr_manager", first: "Hana", last: "Humanresource", job: "HR Manager" },
  { username: "storekeeper", role: "store_keeper", first: "Samuel", last: "Store", job: "Store Keeper" },
  { username: "procurement", role: "procurement_officer", first: "Pawulos", last: "Procurement", job: "Procurement Officer" },
  { username: "sales", role: "sales_officer", first: "Selam", last: "Sales", job: "Sales Officer" },
  { username: "employee", role: "employee", first: "Eden", last: "Employee", job: "Staff" }
];

async function main() {
  if (config.nodeEnv === "production") throw new Error("Demo users must never be created in production.");
  if (!isValidPassword(PASSWORD)) throw new Error(PASSWORD_POLICY_MESSAGE);
  assertDatabaseConfig();
  await connectDatabase();

  const passwordHash = await hashPassword(PASSWORD);
  let number = 0;
  for (const demo of DEMO_USERS) {
    number += 1;
    const role = await prisma.role.findUnique({ where: { slug: demo.role } });
    if (!role) throw new Error(`Role ${demo.role} is missing. Run "npm run seed:roles" first.`);
    const email = `${demo.username}@smart-erp.local`;
    const user = await prisma.user.upsert({
      where: { username: demo.username },
      create: { username: demo.username, email, firstName: demo.first, lastName: demo.last, passwordHash, roleId: role.id, status: "active", mustChangePassword: false },
      update: { passwordHash, roleId: role.id, status: "active", mustChangePassword: false, failedLoginCount: 0, lockedUntil: null, tokenVersion: { increment: 1 } }
    });
    const employee = await prisma.employee.upsert({
      where: { userId: user.id },
      create: { employeeNumber: `EMP-${String(number).padStart(3, "0")}`, userId: user.id, jobTitle: demo.job, hireDate: new Date(), employmentStatus: "active" },
      update: { employmentStatus: "active" }
    });
    await prisma.salaryStructure.upsert({
      where: { employeeId: employee.id },
      create: { employeeId: employee.id, baseSalary: "8000.00", currency: "ETB" },
      update: {}
    });
    console.log(`${demo.username.padEnd(12)} ${demo.role}`);
  }
  console.log(`\nDemo accounts ready. Password: ${PASSWORD}`);
  console.log("Use these for development only; change them before any real use.");
}

main()
  .catch((error) => { console.error("Demo user setup failed:", error.message); process.exitCode = 1; })
  .finally(async () => { await disconnectDatabase(); });
