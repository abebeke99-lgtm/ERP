const { assertDatabaseConfig, config } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { hashPassword } = require("../src/services/passwordPolicy");
const { assertDevelopmentSetup, configureDevelopmentAdmin } = require("./adminSeed");

async function configureAdmin() {
  assertDatabaseConfig();
  assertDevelopmentSetup({
    nodeEnv: config.nodeEnv,
    allowDefaultAdminSeed: process.env.SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED,
    password: process.env.SMART_ERP_DEV_ADMIN_PASSWORD
  });
  await connectDatabase();

  const result = await configureDevelopmentAdmin({
    prisma,
    hashPassword,
    nodeEnv: config.nodeEnv,
    allowDefaultAdminSeed: process.env.SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED,
    password: process.env.SMART_ERP_DEV_ADMIN_PASSWORD
  });

  console.log(result.created
    ? "Created the development administrator. It must change its password before normal access."
    : "Configured the development administrator and required a password change at next login.");
}

configureAdmin()
  .catch((error) => {
    console.error("Development administrator setup failed.", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
