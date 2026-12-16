const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { config, assertDatabaseConfig } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { hashPassword, isValidPassword, PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");

const username = "admin";
const email = "admin@smart-erp.local";
const credentialsPath = path.resolve(__dirname, "../data/initial-admin-credentials.txt");

async function createAdmin() {
  assertDatabaseConfig();
  await connectDatabase();

  const [byUsername, byEmail] = await Promise.all([
    prisma.user.findUnique({ where: { username } }),
    prisma.user.findUnique({ where: { email } })
  ]);
  if (byUsername || byEmail) {
    if (byUsername?.id !== byEmail?.id) {
      throw new Error("The default admin username or email is already assigned to another account; no account was changed.");
    }
    console.log("The default admin account already exists; it was not changed and no password was generated.");
    return;
  }

  const role = await prisma.role.findUnique({ where: { slug: "administrator" } });
  if (!role) {
    throw new Error("The Administrator role is missing. Apply migrations and seed the approved system roles before creating the admin.");
  }

  const password = crypto.randomBytes(36).toString("base64url").slice(0, 12);
  if (!isValidPassword(password)) {
    throw new Error(PASSWORD_POLICY_MESSAGE);
  }
  await fs.mkdir(path.dirname(credentialsPath), { recursive: true });
  await fs.writeFile(
    credentialsPath,
    `Smart ERP initial administrator\nUsername: ${username}\nEmail: ${email}\nTemporary password: ${password}\nChange this password immediately after signing in.\n`,
    { encoding: "utf8", mode: 0o600, flag: "wx" }
  );

  try {
    await prisma.user.create({
      data: {
        username,
        email,
        firstName: "System",
        lastName: "Administrator",
        passwordHash: await hashPassword(password),
        roleId: role.id,
        status: "active",
        mustChangePassword: true
      }
    });
  } catch (error) {
    await fs.rm(credentialsPath, { force: true });
    if (error.code === "P2002") {
      throw new Error("The default admin username or email was created concurrently; no existing account was changed.");
    }
    throw error;
  }

  console.log("Created the initial administrator. Credentials were written to the ignored backend/data/initial-admin-credentials.txt file.");
}

createAdmin()
  .catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown setup error.";
    const safeMessage = message
      .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[PostgreSQL connection URL redacted]")
      .replaceAll(config.databaseUrl || "\0", "[DATABASE_URL REDACTED]")
      .replaceAll(config.directUrl || "\0", "[DIRECT_URL REDACTED]");
    console.error("Initial administrator setup failed.", safeMessage);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
