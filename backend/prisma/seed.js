const { assertDatabaseConfig, config } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { hashPassword } = require("../src/services/passwordPolicy");
const { assertDevelopmentSetup, ensureDefaultAdmin } = require("../scripts/adminSeed");
const { seedRoles } = require("../scripts/seedRoles");

async function seed() {
  assertDatabaseConfig();
  assertDevelopmentSetup({
    nodeEnv: config.nodeEnv,
    allowDefaultAdminSeed: process.env.SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED,
    password: process.env.SMART_ERP_DEV_ADMIN_PASSWORD
  });
  await connectDatabase();
  await seedRoles(prisma);

  const result = await ensureDefaultAdmin({
    prisma,
    hashPassword,
    nodeEnv: config.nodeEnv,
    allowDefaultAdminSeed: process.env.SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED,
    password: process.env.SMART_ERP_DEV_ADMIN_PASSWORD
  });

  console.log(result.created
    ? "Created the development administrator. It must change its password before normal access."
    : "The admin account already exists; its password and account data were left unchanged.");
}

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error("Administrator seeding failed.", error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDatabase();
    });
}

module.exports = { seed };
