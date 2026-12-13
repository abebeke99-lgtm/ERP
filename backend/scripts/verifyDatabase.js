const { assertDatabaseConfig } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");

const REQUIRED_TABLES = [
  "User", "Role", "Permission", "RolePermission", "Department",
  "Task", "TaskAssignment", "Notification", "AuditLog"
];

async function verifyDatabase() {
  assertDatabaseConfig();
  await connectDatabase();

  const rows = await prisma.$queryRaw`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  `;
  const existing = new Set(rows.map(({ table_name }) => table_name));
  const missing = REQUIRED_TABLES.filter((table) => !existing.has(table));
  if (missing.length) {
    throw new Error(`Required PostgreSQL tables are missing: ${missing.join(", ")}. Run npm run db:migrate.`);
  }
  console.log(`Database verification passed for ${REQUIRED_TABLES.length} core PostgreSQL tables.`);
}

verifyDatabase()
  .catch((error) => {
    console.error("Database verification failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
