const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authController = require("../src/controllers/auth.controller");
const { config } = require("../src/config/env");
const { prisma } = require("../src/config/database");
const { configureDevelopmentAdmin, ensureDefaultAdmin } = require("../scripts/adminSeed");
const { PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");

const setup = {
  nodeEnv: "development",
  allowDefaultAdminSeed: "true",
  password: "123456"
};

test("admin seed creates a bcrypt-ready initial admin with mandatory password change", async () => {
  const calls = [];
  const prisma = {
    user: {
      async findUnique({ where }) {
        calls.push(["findUnique", where]);
        return null;
      },
      async create({ data }) {
        calls.push(["create", data]);
        return { id: "created-admin" };
      }
    },
    role: {
      async findUnique({ where }) {
        assert.deepEqual(where, { slug: "administrator" });
        return { id: "administrator-role" };
      }
    }
  };
  const hashPassword = async (password) => {
    assert.equal(password, "123456");
    return "$2b$12$test-hash";
  };

  const result = await ensureDefaultAdmin({ ...setup, prisma, hashPassword });
  assert.deepEqual(result, { created: true, userId: "created-admin" });
  const createData = calls.find(([operation]) => operation === "create")[1];
  assert.equal(createData.username, "admin");
  assert.equal(createData.roleId, "administrator-role");
  assert.equal(createData.status, "active");
  assert.equal(createData.mustChangePassword, true);
  assert.equal(createData.passwordHash, "$2b$12$test-hash");
  assert.equal(Object.hasOwn(createData, "password"), false);
});

test("admin seed does not alter an existing account", async () => {
  let created = false;
  const prisma = {
    user: {
      async findUnique() { return { id: "existing-admin", role: { slug: "administrator" } }; },
      async create() { created = true; }
    },
    role: {
      async findUnique() { throw new Error("Role lookup should not run for an existing account."); }
    }
  };
  const result = await ensureDefaultAdmin({
    ...setup,
    prisma,
    hashPassword: async () => { throw new Error("Existing account password must not be changed."); }
  });
  assert.deepEqual(result, { created: false, userId: "existing-admin" });
  assert.equal(created, false);
});

test("explicit development setup changes only the admin password and requires reset on login", async () => {
  let update;
  const prisma = {
    role: { async findUnique() { return { id: "administrator-role" }; } },
    user: {
      async findUnique({ where }) {
        return where.username
          ? { id: "existing-admin" }
          : { id: "existing-admin" };
      },
      async update(args) {
        update = args;
        return { id: "existing-admin" };
      },
      async create() { throw new Error("Existing admin should be updated."); }
    }
  };
  const result = await configureDevelopmentAdmin({
    ...setup,
    prisma,
    hashPassword: async (password) => {
      assert.equal(password, "123456");
      return "$2b$12$updated-hash";
    }
  });
  assert.deepEqual(result, { created: false, userId: "existing-admin" });
  assert.equal(update.data.passwordHash, "$2b$12$updated-hash");
  assert.equal(update.data.status, "active");
  assert.equal(update.data.mustChangePassword, true);
  assert.deepEqual(update.data.tokenVersion, { increment: 1 });
});

test("default administrator setup rejects production, missing opt-in, and invalid passwords", async () => {
  const prisma = {};
  const hashPassword = async () => "$2b$12$hash";
  await assert.rejects(
    ensureDefaultAdmin({ ...setup, nodeEnv: "production", prisma, hashPassword }),
    /only in development/
  );
  await assert.rejects(
    ensureDefaultAdmin({ ...setup, allowDefaultAdminSeed: undefined, prisma, hashPassword }),
    /explicitly authorize/
  );
  await assert.rejects(
    ensureDefaultAdmin({ ...setup, password: "not valid", prisma, hashPassword }),
    new RegExp(PASSWORD_POLICY_MESSAGE)
  );
});

test("admin login compares bcrypt, returns a JWT and role permissions, and rejects an invalid password", async () => {
  const originalMethods = {
    findFirst: prisma.user.findFirst,
    update: prisma.user.update,
    count: prisma.loginAttempt.count,
    createLoginAttempt: prisma.loginAttempt.create,
    createAuditLog: prisma.auditLog.create,
    createRefreshSession: prisma.refreshSession.create,
    transaction: prisma.$transaction
  };
  const passwordHash = await bcrypt.hash("123456", 12);
  const user = {
    id: "8a4c211e-df50-4a07-852c-3db8e91fba50",
    username: "admin",
<<<<<<< HEAD
    email: "admin@smart-erp.local",
=======
<<<<<<< HEAD
    email: "admin@gmail.com",
=======
    email: "admin@smart-erp.local",
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    status: "active",
    mustChangePassword: true,
    tokenVersion: 0,
    passwordHash,
    role: {
      name: "Administrator",
      slug: "administrator",
      permissions: [{ permission: { resource: "tasks", action: "manage" } }]
    }
  };
  const loginRequest = (password) => ({
    body: { identifier: "admin", password },
    ip: "127.0.0.1",
    socket: { remoteAddress: "127.0.0.1" }
  });
  async function invoke(password) {
    const result = {};
    const res = {
      status(code) {
        result.status = code;
        return this;
      },
      json(payload) {
        result.body = payload;
        return this;
      },
      setHeader(name, value) {
        result.headers = { ...result.headers, [name]: value };
      }
    };
    await authController.login(loginRequest(password), res, (error) => { throw error; });
    return result;
  }

  try {
    prisma.user.findFirst = async () => user;
    prisma.loginAttempt.count = async () => 0;
    prisma.loginAttempt.create = async () => ({});
    prisma.auditLog.create = async () => ({});
    prisma.user.update = async () => ({ ...user, lastLoginAt: new Date() });
    prisma.refreshSession.create = async () => ({});
    prisma.$transaction = async (callback) => callback({
      loginAttempt: { create: async () => ({}) },
      user: { update: async () => ({}) }
    });

    const success = await invoke("123456");
    assert.equal(success.status, undefined);
    assert.equal(success.body.user.username, "admin");
    assert.equal(success.body.user.mustChangePassword, true);
    assert.deepEqual(success.body.user.role, { name: "Administrator", slug: "administrator" });
    assert.deepEqual(success.body.user.permissions, ["tasks:manage"]);
    assert.equal(Object.hasOwn(success.body.user, "passwordHash"), false);
    const claims = jwt.verify(success.body.token, config.jwtSecret, {
      algorithms: ["HS256"],
      issuer: config.jwtIssuer,
      audience: config.jwtAudience
    });
    assert.equal(claims.sub, user.id);
    assert.equal(claims.tokenVersion, 0);

    const failure = await invoke("wrong-password");
    assert.equal(failure.status, 401);
    assert.match(failure.body.error, /incorrect/);
<<<<<<< HEAD
=======
<<<<<<< HEAD

    user.email = "admin@smart-erp.local";
    const disallowedAdminDomain = await invoke("123456");
    assert.equal(disallowedAdminDomain.status, 401);
    assert.match(disallowedAdminDomain.body.error, /incorrect/);

    user.role = { ...user.role, slug: "employee" };
    const nonAdminDomain = await invoke("123456");
    assert.equal(nonAdminDomain.status, undefined);
    assert.equal(nonAdminDomain.body.user.role.slug, "employee");
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  } finally {
    prisma.user.findFirst = originalMethods.findFirst;
    prisma.user.update = originalMethods.update;
    prisma.loginAttempt.count = originalMethods.count;
    prisma.loginAttempt.create = originalMethods.createLoginAttempt;
    prisma.auditLog.create = originalMethods.createAuditLog;
    prisma.refreshSession.create = originalMethods.createRefreshSession;
    prisma.$transaction = originalMethods.transaction;
  }
});
