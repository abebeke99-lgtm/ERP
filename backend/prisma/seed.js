const { assertDatabaseConfig, config } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { hashPassword } = require("../src/services/passwordPolicy");
const { assertDevelopmentSetup, ensureDefaultAdmin } = require("../scripts/adminSeed");
<<<<<<< HEAD
const { seedRoles } = require("../scripts/seedRoles");
=======
<<<<<<< HEAD
=======
const { seedRoles } = require("../scripts/seedRoles");
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

async function seed() {
  assertDatabaseConfig();
  assertDevelopmentSetup({
    nodeEnv: config.nodeEnv,
    allowDefaultAdminSeed: process.env.SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED,
    password: process.env.SMART_ERP_DEV_ADMIN_PASSWORD
  });
  await connectDatabase();
<<<<<<< HEAD
  await seedRoles(prisma);
=======
<<<<<<< HEAD
=======
  await seedRoles(prisma);
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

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
