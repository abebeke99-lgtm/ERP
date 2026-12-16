const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const app = require("../src/app");
const { config } = require("../src/config/env");
const { disconnectDatabase, prisma } = require("../src/config/database");
const createHealthRouter = require("../src/routes/health.routes");
const { requireAuth } = require("../src/middleware/auth");
const { authorize, authorizePermissions } = require("../src/middleware/authorize");
const { hashPassword, isValidPassword, PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");
const authController = require("../src/controllers/auth.controller");
const bcrypt = require("bcryptjs");

function runGuard(guard, user) {
  const result = {};
  const req = { user };
  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    }
  };
  guard(req, res, () => { result.next = true; });
  return result;
}

async function withServer(run, application = app) {
  const server = application.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await run(server.address().port);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

test("role authorization accepts seeded role slugs and names", () => {
  assert.equal(runGuard(authorize("administrator"), { role: { slug: "administrator" } }).next, true);
  assert.equal(runGuard(authorize("Auditor"), { role: { name: "Auditor" } }).next, true);
  assert.equal(runGuard(authorize("administrator"), { role: { slug: "employee" } }).status, 403);
});

test("permission authorization requires every requested permission", () => {
  const user = { role: { permissions: [{ resource: "finance", action: "read" }] } };
  assert.equal(runGuard(authorizePermissions("finance:read"), user).next, true);
  assert.equal(runGuard(authorizePermissions("finance:read", "finance:approve"), user).status, 403);
});

test("password policy accepts the specified examples and rejects invalid values", () => {
  for (const password of ["abc123", "123456", "abcdef", "ABCDEF", "Ab12!x", "test@12", "abcdefghijkl"]) {
    assert.equal(isValidPassword(password), true, password);
  }
  for (const password of ["abc12", "abcdefghijklm", "abc 123", "", "     "]) {
    assert.equal(isValidPassword(password), false, JSON.stringify(password));
  }
});

test("password policy stores bcrypt hashes rather than plaintext", async () => {
  const password = "abc123";
  assert.equal(isValidPassword(password), true);
  const hash = await hashPassword(password);
  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);

  const existingPassword = "Local-Test-Password1!";
  const existingHash = await bcrypt.hash(existingPassword, 12);
  assert.equal(await bcrypt.compare(existingPassword, existingHash), true);
});

test("password change and reset controllers return the shared message for invalid passwords", async () => {
  async function invoke(handler, body) {
    const result = {};
    const req = { body, user: { id: "user-id" } };
    const res = {
      status(code) {
        result.status = code;
        return this;
      },
      json(payload) {
        result.body = payload;
        return this;
      }
    };
    await handler(req, res, (error) => { throw error; });
    return result;
  }

  const changeResult = await invoke(authController.changePassword, {
    currentPassword: "Current123!",
    newPassword: "abc12"
  });
  assert.equal(changeResult.status, 400);
  assert.equal(changeResult.body.error, PASSWORD_POLICY_MESSAGE);

  const resetResult = await invoke(authController.resetPassword, {
    token: "valid-looking-token",
    newPassword: "abc 123"
  });
  assert.equal(resetResult.status, 400);
  assert.equal(resetResult.body.error, PASSWORD_POLICY_MESSAGE);
});

test("public registration creates an employee profile without starting an authenticated session", async () => {
  const originalRoleLookup = prisma.role.findUnique;
  const originalTransaction = prisma.$transaction;
  let createdUser;
  let createdEmployee;
  try {
    prisma.role.findUnique = async ({ where }) => {
      assert.deepEqual(where, { slug: "employee" });
      return { id: "employee-role" };
    };
    prisma.$transaction = async (operation) => operation({
      user: {
        async create({ data }) {
          createdUser = data;
          return {
            id: "registered-user",
            ...data,
            status: "active",
            mustChangePassword: false,
            role: { name: "Employee", slug: "employee", permissions: [] }
          };
        }
      },
      employee: {
        async create({ data }) {
          createdEmployee = data;
          return data;
        }
      }
    });

    const result = {};
    await authController.register({
      body: {
        firstName: "New",
        lastName: "Employee",
        email: "new.employee@example.test",
        phone: "+1 (555) 010-1234",
        password: "SmartErp1!",
        role: "administrator"
      }
    }, {
      status(code) { result.status = code; return this; },
      json(body) { result.body = body; return this; }
    }, (error) => { throw error; });

    assert.equal(result.status, 201);
    assert.equal(createdUser.roleId, "employee-role");
    assert.equal(createdUser.username, null);
    assert.equal(createdUser.email, "new.employee@example.test");
    assert.equal(createdEmployee.phone, "+1 (555) 010-1234");
    assert.equal(result.body.user.role.slug, "employee");
    assert.equal(Object.hasOwn(result.body, "token"), false);
  } finally {
    prisma.role.findUnique = originalRoleLookup;
    prisma.$transaction = originalTransaction;
  }
});

test("public registration surfaces duplicate email conflicts", async () => {
  const originalRoleLookup = prisma.role.findUnique;
  const originalTransaction = prisma.$transaction;
  try {
    prisma.role.findUnique = async () => ({ id: "employee-role" });
    prisma.$transaction = async (operation) => operation({
      user: {
        async create() {
          const error = new Error("Unique constraint failed.");
          error.code = "P2002";
          throw error;
        }
      },
      employee: { async create() { throw new Error("Employee should not be created."); } }
    });

    const result = {};
    await authController.register({
      body: {
        firstName: "Duplicate",
        lastName: "Employee",
        email: "existing@example.test",
        phone: "555 010 1234",
        password: "SmartErp1!"
      }
    }, {
      status(code) { result.status = code; return this; },
      json(body) { result.body = body; return this; }
    }, (error) => { throw error; });

    assert.equal(result.status, 409);
    assert.match(result.body.error, /already registered/);
  } finally {
    prisma.role.findUnique = originalRoleLookup;
    prisma.$transaction = originalTransaction;
  }
});

test("authentication rejects malformed bearer tokens", async () => {
  const result = {};
  const req = { get: () => "not-a-bearer-token" };
  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    }
  };
  await requireAuth(req, res, (error) => { throw error; });
  assert.equal(result.status, 401);
});

test("logout revokes the authenticated user's tokens and refresh sessions", async () => {
  const originalMethods = {
    updateMany: prisma.user.updateMany,
    createAuditLog: prisma.auditLog.create,
    updateRefreshSessions: prisma.refreshSession.updateMany
  };
  let auditEntry;
  let refreshUpdate;
  try {
    prisma.user.updateMany = async ({ where, data }) => {
      assert.deepEqual(where, { id: "user-id", tokenVersion: 4 });
      assert.deepEqual(data, { tokenVersion: { increment: 1 } });
      return { count: 1 };
    };
    prisma.auditLog.create = async ({ data }) => { auditEntry = data; };
    prisma.refreshSession.updateMany = async ({ where, data }) => {
      refreshUpdate = { where, data };
      return { count: 1 };
    };

    const result = {};
    await authController.logout({
      user: { id: "user-id", role: { slug: "administrator" } },
      authTokenVersion: 4
    }, {
      status(code) { result.status = code; return this; },
      setHeader(name, value) { result.header = [name, value]; },
      end() { result.ended = true; return this; }
    }, (error) => { throw error; });

    assert.equal(result.status, 204);
    assert.equal(result.ended, true);
    assert.deepEqual(result.header, [
      "Set-Cookie",
      `smart_erp_refresh=; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=0${config.nodeEnv === "production" ? "; Secure" : ""}`
    ]);
    assert.equal(auditEntry.action, "auth.logout");
    assert.deepEqual(refreshUpdate.where, { userId: "user-id", revokedAt: null });
    assert.ok(refreshUpdate.data.revokedAt instanceof Date);
  } finally {
    prisma.user.updateMany = originalMethods.updateMany;
    prisma.auditLog.create = originalMethods.createAuditLog;
    prisma.refreshSession.updateMany = originalMethods.updateRefreshSessions;
  }
});

test("auth endpoints validate registration and protect profile and task routes", async () => {
  await withServer(async (port) => {
    const registration = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "x", email: "person@example.com", password: "Weak" })
    });
    assert.equal(registration.status, 400);
    assert.match((await registration.json()).error, /Username/);

    const invalidPassword = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "valid_user", email: "person@example.com", password: "abc12" })
    });
    assert.equal(invalidPassword.status, 400);
    assert.equal((await invalidPassword.json()).error, PASSWORD_POLICY_MESSAGE);

    for (const route of [
      "/api/auth/me",
      "/api/erp/dashboard/dashboard",
      "/api/tasks",
      "/api/notifications",
      "/api/admin/users"
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`);
      assert.equal(response.status, 401, `${route} should require authentication`);
    }
  });
});

test("the localhost development frontend can make credentialed API requests", async () => {
  await withServer(async (port) => {
    const response = await fetch(`http://127.0.0.1:${port}/api/auth/not-found`, {
      method: "OPTIONS",
      headers: {
        origin: "http://localhost:3000",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type"
      }
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal(response.headers.get("access-control-allow-credentials"), "true");
  });
});

test("database health aliases return unavailable when PostgreSQL cannot answer a real query", async () => {
  const healthApp = express();
  const healthRoutes = createHealthRouter(async () => ({
    connected: false,
    databaseName: config.databaseName
  }));
  healthApp.use("/health", healthRoutes);
  healthApp.use("/api/health", healthRoutes);

  await withServer(async (port) => {
    for (const route of ["/health", "/api/health"]) {
      const health = await fetch(`http://127.0.0.1:${port}${route}`);
      const body = await health.json();
      assert.equal(health.status, 503);
      assert.equal(body.status, "unavailable");
      assert.equal(body.backend, "running");
      assert.equal(body.database, "disconnected");
      assert.equal(body.databaseName, config.databaseName);
    }
  }, healthApp);
});

test.after(async () => {
  await disconnectDatabase();
});
