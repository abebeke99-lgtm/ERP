const { config, assertDatabaseConfig } = require("../src/config/env");
const { connectDatabase, disconnectDatabase, prisma } = require("../src/config/database");
const { hashPassword } = require("../src/services/passwordPolicy");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_DOMAIN_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

class AdminLoginConfigurationError extends Error {}

async function configureAdminLogin({
  prismaClient,
  email,
  password,
  adminEmailDomain,
  hash
}) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw new AdminLoginConfigurationError("ADMIN_LOGIN_EMAIL must be a valid email address.");
  }
  if (!EMAIL_DOMAIN_PATTERN.test(adminEmailDomain)) {
    throw new AdminLoginConfigurationError("ADMIN_EMAIL_DOMAIN must be a valid email domain.");
  }
  if (normalizedEmail.split("@").pop() !== adminEmailDomain) {
    throw new AdminLoginConfigurationError("ADMIN_LOGIN_EMAIL must use the configured administrator email domain.");
  }
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 72) {
    throw new AdminLoginConfigurationError("ADMIN_LOGIN_PASSWORD must be a valid bcrypt-compatible password.");
  }

  const administrators = await prismaClient.user.findMany({
    where: { role: { slug: "administrator" } },
    select: { id: true }
  });
  if (administrators.length !== 1) {
    throw new AdminLoginConfigurationError("Expected exactly one existing administrator; no accounts were changed.");
  }

  const administratorId = administrators[0].id;
  const emailOwner = await prismaClient.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true }
  });
  if (emailOwner && emailOwner.id !== administratorId) {
    throw new AdminLoginConfigurationError("The requested email is assigned to another account; no accounts were changed.");
  }

  const passwordHash = await hash(password);
  await prismaClient.$transaction(async (tx) => {
    const currentAdmins = await tx.user.count({
      where: { role: { slug: "administrator" } }
    });
    const currentAdmin = await tx.user.findUnique({
      where: { id: administratorId },
      select: { id: true, role: { select: { slug: true } } }
    });
    const currentEmailOwner = await tx.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true }
    });
    if (currentAdmins !== 1 || currentAdmin?.role?.slug !== "administrator"
      || (currentEmailOwner && currentEmailOwner.id !== administratorId)) {
      throw new AdminLoginConfigurationError("Administrator account state changed during setup; no accounts were changed.");
    }

    await tx.user.update({
      where: { id: administratorId },
      data: {
        email: normalizedEmail,
        passwordHash,
        status: "active",
        mustChangePassword: false,
        tokenVersion: { increment: 1 },
        failedLoginCount: 0,
        lockedUntil: null
      }
    });
  }, { isolationLevel: "Serializable" });
}

async function main() {
  if (process.env.SMART_ERP_ALLOW_ADMIN_LOGIN_UPDATE !== "true") {
    throw new Error("Set SMART_ERP_ALLOW_ADMIN_LOGIN_UPDATE=true to authorize this one-time account update.");
  }
  assertDatabaseConfig();
  await connectDatabase();

  await configureAdminLogin({
    prismaClient: prisma,
    email: process.env.ADMIN_LOGIN_EMAIL,
    password: process.env.ADMIN_LOGIN_PASSWORD,
    adminEmailDomain: config.adminEmailDomain,
    hash: hashPassword
  });
  console.log("Configured the existing administrator account. No administrator account was created.");
}

if (require.main === module) {
  main()
    .catch((error) => {
      const message = error instanceof AdminLoginConfigurationError
        ? error.message
        : "The database update failed; check connectivity and account state.";
      console.error("Administrator login configuration failed.", message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDatabase();
    });
}

module.exports = { configureAdminLogin };
