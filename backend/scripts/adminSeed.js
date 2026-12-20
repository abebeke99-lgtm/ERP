const { isValidPassword, PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");

const ADMIN_USERNAME = "admin";
const ADMIN_EMAIL = "admin@smart-erp.local";

function assertDevelopmentSetup({ nodeEnv, allowDefaultAdminSeed, password }) {
  if (nodeEnv !== "development") {
    throw new Error("The default administrator setup is available only in development.");
  }
  if (allowDefaultAdminSeed !== "true") {
    throw new Error("Set SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED=true to explicitly authorize development setup.");
  }
  if (!isValidPassword(password)) {
    throw new Error(PASSWORD_POLICY_MESSAGE);
  }
}

async function ensureDefaultAdmin({ prisma, hashPassword, nodeEnv, allowDefaultAdminSeed, password }) {
  assertDevelopmentSetup({ nodeEnv, allowDefaultAdminSeed, password });

  const existing = await prisma.user.findUnique({
    where: { username: ADMIN_USERNAME },
    select: { id: true, role: { select: { slug: true } } }
  });
  if (existing) {
    if (existing.role?.slug !== "administrator") {
      throw new Error("The username admin is already assigned to a non-administrator account; no account was changed.");
    }
    return { created: false, userId: existing.id };
  }

  const emailOwner = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (emailOwner) {
    throw new Error("The default administrator email is already assigned to another user; no account was changed.");
  }

  const role = await prisma.role.findUnique({ where: { slug: "administrator" } });
  if (!role) {
    throw new Error("The Administrator role is missing. Run the system role seed before creating the administrator.");
  }

  try {
    const user = await prisma.user.create({
      data: {
        username: ADMIN_USERNAME,
        email: ADMIN_EMAIL,
        firstName: "System",
        lastName: "Administrator",
        passwordHash: await hashPassword(password),
        roleId: role.id,
        status: "active",
        mustChangePassword: true
      },
      select: { id: true }
    });
    return { created: true, userId: user.id };
  } catch (error) {
    if (error.code === "P2002") {
      const concurrentUser = await prisma.user.findUnique({ where: { username: ADMIN_USERNAME }, select: { id: true } });
      if (concurrentUser) return { created: false, userId: concurrentUser.id };
    }
    throw error;
  }
}

async function configureDevelopmentAdmin({ prisma, hashPassword, nodeEnv, allowDefaultAdminSeed, password }) {
  assertDevelopmentSetup({ nodeEnv, allowDefaultAdminSeed, password });

  const role = await prisma.role.findUnique({ where: { slug: "administrator" } });
  if (!role) {
    throw new Error("The Administrator role is missing. Run the system role seed before configuring the administrator.");
  }

  const user = await prisma.user.findUnique({ where: { username: ADMIN_USERNAME }, select: { id: true } });
  const emailOwner = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL }, select: { id: true } });
  if (emailOwner && emailOwner.id !== user?.id) {
    throw new Error("The default administrator email is already assigned to another user; no account was changed.");
  }

  const passwordHash = await hashPassword(password);
  if (user) {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        roleId: role.id,
        status: "active",
        mustChangePassword: true,
        tokenVersion: { increment: 1 },
        failedLoginCount: 0,
        lockedUntil: null
      },
      select: { id: true }
    });
    return { created: false, userId: updatedUser.id };
  }

  const createdUser = await prisma.user.create({
    data: {
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      firstName: "System",
      lastName: "Administrator",
      passwordHash,
      roleId: role.id,
      status: "active",
      mustChangePassword: true
    },
    select: { id: true }
  });
  return { created: true, userId: createdUser.id };
}

module.exports = { assertDevelopmentSetup, configureDevelopmentAdmin, ensureDefaultAdmin };
