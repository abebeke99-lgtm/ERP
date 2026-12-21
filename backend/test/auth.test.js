const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
<<<<<<< HEAD
const crypto = require("node:crypto");
=======
<<<<<<< HEAD
=======
const crypto = require("node:crypto");
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const express = require("express");
const app = require("../src/app");
const { config } = require("../src/config/env");
const { disconnectDatabase, prisma } = require("../src/config/database");
<<<<<<< HEAD
const authRoutes = require("../src/routes/auth.routes");
const nodemailer = require("nodemailer");
=======
<<<<<<< HEAD
=======
const authRoutes = require("../src/routes/auth.routes");
const nodemailer = require("nodemailer");
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
const createHealthRouter = require("../src/routes/health.routes");
const { requireAuth } = require("../src/middleware/auth");
const { authorize, authorizePermissions } = require("../src/middleware/authorize");
const { hashPassword, isValidPassword, PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");
const authController = require("../src/controllers/auth.controller");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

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

async function invokeAuthController(handler, body) {
  const result = {};
  await handler({ body }, {
    status(code) {
      result.status = code;
      return this;
    },
    json(payload) {
      result.body = payload;
      return this;
    }
  }, (error) => { throw error; });
  return result;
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

<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("forced first-login password change uses the authenticated session without a temporary password field", async () => {
  const originalFindUnique = prisma.user.findUnique;
  const originalFindFirst = prisma.user.findFirst;
  const originalUserUpdate = prisma.user.update;
  const originalTransaction = prisma.$transaction;
  const originalLoginAttemptCount = prisma.loginAttempt.count;
  const originalLoginAttemptCreate = prisma.loginAttempt.create;
  const originalAuditLogCreate = prisma.auditLog.create;
  const originalRefreshSessionCreate = prisma.refreshSession.create;
  const originalJwtSecret = config.jwtSecret;
  const originalJwtExpiresIn = config.jwtExpiresIn;
  const existingHash = await bcrypt.hash("temporary1", 4);
  let updatedData;
  try {
    prisma.user.findUnique = async () => ({
      id: "forced-user",
      passwordHash: existingHash,
      mustChangePassword: true
    });
    prisma.$transaction = async (operation) => operation({
      user: {
        async updateMany({ where, data }) {
          assert.deepEqual(where, { id: "forced-user", tokenVersion: 3 });
          updatedData = data;
          return { count: 1 };
        }
      },
      refreshSession: {
        async updateMany() { return { count: 1 }; }
      }
    });

    const result = {};
    await authController.changePassword({
      body: { newPassword: "newpass123" },
      user: { id: "forced-user", mustChangePassword: true },
      authTokenVersion: 3
    }, {
      status(code) { result.status = code; return this; },
      json(body) { result.body = body; return this; }
    }, (error) => { throw error; });

    assert.equal(result.status, undefined);
    assert.equal(result.body.message, "Password changed. Sign in again with your new password.");
    assert.equal(await bcrypt.compare("newpass123", updatedData.passwordHash), true);
    assert.equal(updatedData.mustChangePassword, false);
    assert.deepEqual(updatedData.tokenVersion, { increment: 1 });

    const updatedUser = {
      id: "forced-user",
      username: "forced.user",
      email: "forced.user@example.test",
      status: "active",
      mustChangePassword: false,
      tokenVersion: 4,
      passwordHash: updatedData.passwordHash,
      role: { name: "Employee", slug: "employee", permissions: [] }
    };
    prisma.user.findFirst = async () => updatedUser;
    prisma.user.update = async () => updatedUser;
    prisma.loginAttempt.count = async () => 0;
    prisma.loginAttempt.create = async () => ({});
    prisma.auditLog.create = async () => ({});
    prisma.refreshSession.create = async () => ({});
    config.jwtSecret = "test-jwt-secret-that-is-at-least-32-characters";
    config.jwtExpiresIn = "15m";
    const loginResult = {};
    await authController.login({
      body: { email: updatedUser.email, password: "newpass123" }
    }, {
      setHeader() {},
      json(body) { loginResult.body = body; return this; }
    }, (error) => { throw error; });
    assert.equal(loginResult.body.user.email, updatedUser.email);
    assert.equal(typeof loginResult.body.token, "string");
  } finally {
    prisma.user.findUnique = originalFindUnique;
    prisma.user.findFirst = originalFindFirst;
    prisma.user.update = originalUserUpdate;
    prisma.$transaction = originalTransaction;
    prisma.loginAttempt.count = originalLoginAttemptCount;
    prisma.loginAttempt.create = originalLoginAttemptCreate;
    prisma.auditLog.create = originalAuditLogCreate;
    prisma.refreshSession.create = originalRefreshSessionCreate;
    config.jwtSecret = originalJwtSecret;
    config.jwtExpiresIn = originalJwtExpiresIn;
  }
});

test("ordinary password changes still require the current password", async () => {
  const originalFindUnique = prisma.user.findUnique;
  let lookedUpUser = false;
  try {
    prisma.user.findUnique = async () => {
      lookedUpUser = true;
      return null;
    };
    const result = {};
    await authController.changePassword({
      body: { newPassword: "newpass123" },
      user: { id: "ordinary-user", mustChangePassword: false }
    }, {
      status(code) { result.status = code; return this; },
      json(body) { result.body = body; return this; }
    }, (error) => { throw error; });

    assert.equal(result.status, 400);
    assert.equal(result.body.error, "Enter your current password.");
    assert.equal(lookedUpUser, false);
  } finally {
    prisma.user.findUnique = originalFindUnique;
  }
});

test("forgot password reports missing SMTP configuration without looking up an account", async () => {
  const originalSmtp = {
    smtpHost: config.smtpHost,
    smtpUser: config.smtpUser,
    smtpPass: config.smtpPass,
    smtpFrom: config.smtpFrom
  };
  const originalFindUnique = prisma.user.findUnique;
  let lookedUpAccount = false;
  try {
    Object.assign(config, { smtpHost: "", smtpUser: "", smtpPass: "", smtpFrom: "" });
    prisma.user.findUnique = async () => {
      lookedUpAccount = true;
      return null;
    };

    const invalidEmail = await invokeAuthController(authController.forgotPassword, {
      email: "not-an-email"
    });
    assert.equal(invalidEmail.status, 400);

    const result = await invokeAuthController(authController.forgotPassword, {
      email: "person@example.test"
    });

    assert.equal(result.status, 503);
    assert.match(result.body.error, /SMTP_HOST/);
    assert.equal(lookedUpAccount, false);
  } finally {
    Object.assign(config, originalSmtp);
    prisma.user.findUnique = originalFindUnique;
  }
});

test("forgot password API reports missing SMTP configuration", async () => {
  const originalSmtp = {
    smtpHost: config.smtpHost,
    smtpUser: config.smtpUser,
    smtpPass: config.smtpPass,
    smtpFrom: config.smtpFrom
  };
  try {
    Object.assign(config, { smtpHost: "", smtpUser: "", smtpPass: "", smtpFrom: "" });
    await withServer(async (port) => {
      const response = await fetch(`http://127.0.0.1:${port}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "person@example.test" })
      });
      assert.equal(response.status, 503);
      assert.match((await response.json()).error, /SMTP_HOST/);
    });
  } finally {
    Object.assign(config, originalSmtp);
  }
});

test("forgot password emails a branded single-use link while returning a generic response", async () => {
  const originalSmtp = {
    smtpHost: config.smtpHost,
    smtpUser: config.smtpUser,
    smtpPass: config.smtpPass,
    smtpFrom: config.smtpFrom,
    clientOrigin: config.clientOrigin
  };
  const originalFindUnique = prisma.user.findUnique;
  const originalTransaction = prisma.$transaction;
  const originalCreateTransport = nodemailer.createTransport;
  const user = { id: "reset-user", email: "person@example.test", status: "active" };
  let createdToken;
  let email;
  try {
    Object.assign(config, {
      smtpHost: "smtp.example.test",
      smtpUser: "mailer@example.test",
      smtpPass: "test-mail-password",
      smtpFrom: "Smart ERP <mailer@example.test>",
      clientOrigin: "https://erp.example.test"
    });
    prisma.user.findUnique = async ({ where }) => {
      assert.deepEqual(where, { email: user.email });
      return user;
    };
    prisma.$transaction = async (operation) => operation({
      passwordResetToken: {
        async deleteMany() { return { count: 0 }; },
        async create({ data }) { createdToken = data; return data; }
      }
    });
    nodemailer.createTransport = (transportConfig) => {
      assert.equal(transportConfig.host, config.smtpHost);
      return {
        async sendMail(mail) { email = mail; }
      };
    };

    const result = await invokeAuthController(authController.forgotPassword, {
      email: " PERSON@example.test "
    });

    assert.equal(result.status, undefined);
    assert.equal(result.body.message, "If the account exists, reset instructions will be emailed when delivery is available. If no email arrives, contact your system administrator.");
    assert.equal(email.to, user.email);
    assert.match(email.subject, /Smart ERP password reset/);
    assert.match(email.html, /Smart ERP/);
    assert.match(email.html, /single-use link expires in 30 minutes/i);
    assert.match(email.text, /If you did not request this change/);

    const resetLink = email.text.match(/https:\/\/\S+/)[0];
    const token = new URL(resetLink).searchParams.get("token");
    const expectedHash = crypto.createHash("sha256").update(token).digest("hex");
    assert.equal(createdToken.tokenHash, expectedHash);
    assert.ok(createdToken.expiresAt.getTime() > Date.now() + 29 * 60 * 1000);
    assert.ok(createdToken.expiresAt.getTime() <= Date.now() + 30 * 60 * 1000);
    assert.equal(JSON.stringify(result.body).includes(token), false);
  } finally {
    Object.assign(config, originalSmtp);
    prisma.user.findUnique = originalFindUnique;
    prisma.$transaction = originalTransaction;
    nodemailer.createTransport = originalCreateTransport;
  }
});

test("forgot password gives the same success response for unknown accounts", async () => {
  const originalSmtp = {
    smtpHost: config.smtpHost,
    smtpUser: config.smtpUser,
    smtpPass: config.smtpPass,
    smtpFrom: config.smtpFrom
  };
  const originalFindUnique = prisma.user.findUnique;
  const originalCreateTransport = nodemailer.createTransport;
  let emailSent = false;
  try {
    Object.assign(config, {
      smtpHost: "smtp.example.test",
      smtpUser: "mailer@example.test",
      smtpPass: "test-mail-password",
      smtpFrom: "Smart ERP <mailer@example.test>"
    });
    prisma.user.findUnique = async () => null;
    nodemailer.createTransport = () => {
      emailSent = true;
      throw new Error("No email should be sent for unknown users.");
    };

    const result = await invokeAuthController(authController.forgotPassword, {
      email: "unknown@example.test"
    });

    assert.equal(result.status, undefined);
    assert.equal(result.body.message, "If the account exists, reset instructions will be emailed when delivery is available. If no email arrives, contact your system administrator.");
    assert.equal(emailSent, false);
  } finally {
    Object.assign(config, originalSmtp);
    prisma.user.findUnique = originalFindUnique;
    nodemailer.createTransport = originalCreateTransport;
  }
});

test("forgot password removes an unsent token and does not log mail errors", async () => {
  const originalSmtp = {
    smtpHost: config.smtpHost,
    smtpUser: config.smtpUser,
    smtpPass: config.smtpPass,
    smtpFrom: config.smtpFrom
  };
  const originalFindUnique = prisma.user.findUnique;
  const originalTransaction = prisma.$transaction;
  const originalTokenDeleteMany = prisma.passwordResetToken.deleteMany;
  const originalCreateTransport = nodemailer.createTransport;
  const originalConsoleError = console.error;
  let cleanup;
  const logged = [];
  try {
    Object.assign(config, {
      smtpHost: "smtp.example.test",
      smtpUser: "mailer@example.test",
      smtpPass: "test-mail-password",
      smtpFrom: "Smart ERP <mailer@example.test>"
    });
    prisma.user.findUnique = async () => ({
      id: "reset-user",
      email: "person@example.test",
      status: "active"
    });
    prisma.$transaction = async (operation) => operation({
      passwordResetToken: {
        async deleteMany() { return { count: 0 }; },
        async create({ data }) { return data; }
      }
    });
    prisma.passwordResetToken.deleteMany = async (args) => {
      cleanup = args;
      return { count: 1 };
    };
    nodemailer.createTransport = () => ({
      async sendMail() { throw new Error("private SMTP failure detail"); }
    });
    console.error = (message) => logged.push(message);

    const result = await invokeAuthController(authController.forgotPassword, {
      email: "person@example.test"
    });

    assert.equal(result.status, undefined);
    assert.match(result.body.message, /If the account exists/);
    assert.equal(cleanup.where.tokenHash.length, 64);
    assert.deepEqual(logged, ["Password reset email delivery failed."]);
  } finally {
    Object.assign(config, originalSmtp);
    prisma.user.findUnique = originalFindUnique;
    prisma.$transaction = originalTransaction;
    prisma.passwordResetToken.deleteMany = originalTokenDeleteMany;
    nodemailer.createTransport = originalCreateTransport;
    console.error = originalConsoleError;
  }
});

test("reset password atomically consumes a token and revokes existing sessions", async () => {
  const originalTokenLookup = prisma.passwordResetToken.findUnique;
  const originalUserLookup = prisma.user.findUnique;
  const originalUserFindFirst = prisma.user.findFirst;
  const originalUserUpdate = prisma.user.update;
  const originalTransaction = prisma.$transaction;
  const originalLoginAttemptCount = prisma.loginAttempt.count;
  const originalLoginAttemptCreate = prisma.loginAttempt.create;
  const originalAuditLogCreate = prisma.auditLog.create;
  const originalRefreshSessionCreate = prisma.refreshSession.create;
  const originalJwtSecret = config.jwtSecret;
  const originalJwtExpiresIn = config.jwtExpiresIn;
  const token = "unit-test-reset-token";
  const user = { id: "reset-user", email: "person@example.test", status: "active" };
  let lookupHash;
  let consumedToken;
  let userUpdate;
  let revokedSessions;
  try {
    prisma.passwordResetToken.findUnique = async ({ where }) => {
      lookupHash = where.tokenHash;
      return {
        id: "reset-token-id",
        userId: user.id,
        usedAt: null,
        expiresAt: new Date(Date.now() + 60_000)
      };
    };
    prisma.user.findUnique = async () => user;
    prisma.$transaction = async (operation) => operation({
      passwordResetToken: {
        async updateMany(args) {
          consumedToken = args;
          return { count: 1 };
        },
        async deleteMany() { return { count: 0 }; }
      },
      user: {
        async update(args) {
          userUpdate = args;
          return args.data;
        }
      },
      refreshSession: {
        async updateMany(args) {
          revokedSessions = args;
          return { count: 2 };
        }
      }
    });

    const result = await invokeAuthController(authController.resetPassword, {
      token,
      newPassword: "abc123"
    });

    assert.equal(result.status, undefined);
    assert.match(result.body.message, /Password reset successfully/);
    assert.equal(lookupHash, crypto.createHash("sha256").update(token).digest("hex"));
    assert.deepEqual(consumedToken.where, {
      id: "reset-token-id",
      usedAt: null,
      expiresAt: { gt: consumedToken.data.usedAt }
    });
    assert.equal(consumedToken.data.usedAt instanceof Date, true);
    assert.equal(userUpdate.where.id, user.id);
    assert.equal(await bcrypt.compare("abc123", userUpdate.data.passwordHash), true);
    assert.equal(userUpdate.data.tokenVersion.increment, 1);
    assert.deepEqual(revokedSessions.where, { userId: user.id, revokedAt: null });

    const loginUser = {
      ...user,
      passwordHash: userUpdate.data.passwordHash,
      tokenVersion: 1,
      role: { slug: "employee", name: "Employee", permissions: [] }
    };
    prisma.user.findFirst = async () => loginUser;
    prisma.user.update = async () => loginUser;
    prisma.loginAttempt.count = async () => 0;
    prisma.loginAttempt.create = async () => ({});
    prisma.auditLog.create = async () => ({});
    prisma.refreshSession.create = async () => ({});
    config.jwtSecret = "test-jwt-secret-that-is-at-least-32-characters";
    config.jwtExpiresIn = "15m";
    const loginResult = {};
    await authController.login({ body: { email: user.email, password: "abc123" } }, {
      setHeader() {},
      json(payload) {
        loginResult.body = payload;
        return this;
      }
    }, (error) => { throw error; });
    assert.equal(loginResult.body.user.email, user.email);
    assert.equal(typeof loginResult.body.token, "string");
  } finally {
    prisma.passwordResetToken.findUnique = originalTokenLookup;
    prisma.user.findUnique = originalUserLookup;
    prisma.user.findFirst = originalUserFindFirst;
    prisma.user.update = originalUserUpdate;
    prisma.$transaction = originalTransaction;
    prisma.loginAttempt.count = originalLoginAttemptCount;
    prisma.loginAttempt.create = originalLoginAttemptCreate;
    prisma.auditLog.create = originalAuditLogCreate;
    prisma.refreshSession.create = originalRefreshSessionCreate;
    config.jwtSecret = originalJwtSecret;
    config.jwtExpiresIn = originalJwtExpiresIn;
  }
});

test("reset password rejects an already-consumed token without changing the user", async () => {
  const originalTokenLookup = prisma.passwordResetToken.findUnique;
  const originalUserLookup = prisma.user.findUnique;
  const originalTransaction = prisma.$transaction;
  let userUpdated = false;
  try {
    prisma.passwordResetToken.findUnique = async () => ({
      id: "reset-token-id",
      userId: "reset-user",
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000)
    });
    prisma.user.findUnique = async () => ({ id: "reset-user", status: "active" });
    prisma.$transaction = async (operation) => operation({
      passwordResetToken: {
        async updateMany() { return { count: 0 }; },
        async deleteMany() { return { count: 0 }; }
      },
      user: {
        async update() {
          userUpdated = true;
          return {};
        }
      },
      refreshSession: { async updateMany() { return { count: 0 }; } }
    });

    const result = await invokeAuthController(authController.resetPassword, {
      token: "already-used-token",
      newPassword: "abc123"
    });

    assert.equal(result.status, 400);
    assert.match(result.body.error, /invalid or expired/);
    assert.equal(userUpdated, false);
  } finally {
    prisma.passwordResetToken.findUnique = originalTokenLookup;
    prisma.user.findUnique = originalUserLookup;
    prisma.$transaction = originalTransaction;
  }
});

test("reset password rejects expired tokens before changing the password", async () => {
  const originalTokenLookup = prisma.passwordResetToken.findUnique;
  const originalUserLookup = prisma.user.findUnique;
  const originalTransaction = prisma.$transaction;
  let userLookedUp = false;
  try {
    prisma.passwordResetToken.findUnique = async () => ({
      id: "expired-token-id",
      userId: "reset-user",
      usedAt: null,
      expiresAt: new Date(Date.now() - 1)
    });
    prisma.user.findUnique = async () => {
      userLookedUp = true;
      return null;
    };
    prisma.$transaction = async () => {
      throw new Error("An expired token must not start a transaction.");
    };

    const result = await invokeAuthController(authController.resetPassword, {
      token: "expired-reset-token",
      newPassword: "abc123"
    });

    assert.equal(result.status, 400);
    assert.match(result.body.error, /invalid or expired/);
    assert.equal(userLookedUp, false);
  } finally {
    prisma.passwordResetToken.findUnique = originalTokenLookup;
    prisma.user.findUnique = originalUserLookup;
    prisma.$transaction = originalTransaction;
  }
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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

<<<<<<< HEAD
=======
<<<<<<< HEAD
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

=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("refresh rotates a valid session atomically and returns the new token only as an HttpOnly cookie", async () => {
  const originalTransaction = prisma.$transaction;
  const oldRefreshToken = "old-refresh-token";
  const session = {
    id: "refresh-session",
    userId: "refresh-user",
    revokedAt: null,
    expiresAt: new Date(Date.now() + 60_000)
  };
  const user = {
    id: session.userId,
    username: "refresh.user",
    email: "refresh.user@example.test",
    status: "active",
    mustChangePassword: false,
    tokenVersion: 2,
    role: { name: "Employee", slug: "employee", permissions: [] }
  };
  let consumedWhere;
  let replacement;
  try {
    prisma.$transaction = async (operation) => operation({
      refreshSession: {
        async findUnique({ where }) {
          assert.equal(where.tokenHash, crypto.createHash("sha256").update(oldRefreshToken).digest("hex"));
          return session;
        },
        async updateMany({ where }) {
          consumedWhere = where;
          return { count: 1 };
        },
        async create({ data }) { replacement = data; }
      },
      user: {
        async findUnique({ where }) {
          assert.equal(where.id, user.id);
          return user;
        }
      }
    });

    const result = {};
    await authController.refresh({ headers: { cookie: `smart_erp_refresh=${oldRefreshToken}` } }, {
      status(code) { result.status = code; return this; },
      setHeader(name, value) { result[name] = value; },
      json(body) { result.body = body; return this; }
    }, (error) => { throw error; });

    assert.equal(result.status, undefined);
    assert.equal(result.body.user.email, user.email);
    assert.equal(typeof result.body.token, "string");
    assert.equal(consumedWhere.id, session.id);
    assert.equal(consumedWhere.revokedAt, null);
    assert.ok(consumedWhere.expiresAt.gt instanceof Date);
    const rotatedToken = result["Set-Cookie"].match(/smart_erp_refresh=([^;]+)/)[1];
    assert.equal(replacement.userId, user.id);
    assert.equal(replacement.tokenHash, crypto.createHash("sha256").update(rotatedToken).digest("hex"));
    assert.equal(JSON.stringify(result.body).includes(rotatedToken), false);
    assert.match(result["Set-Cookie"], /HttpOnly/);
    assert.match(result["Set-Cookie"], /SameSite=Strict/);
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

test("invalid and missing refresh cookies are cleared without exposing a session", async () => {
  const originalTransaction = prisma.$transaction;
  let databaseQueried = false;
  try {
    prisma.$transaction = async (operation) => operation({
      refreshSession: {
        async findUnique() {
          databaseQueried = true;
          return {
            id: "expired-session",
            revokedAt: null,
            expiresAt: new Date(Date.now() - 1)
          };
        }
      }
    });

    for (const [cookie, expectedMessage] of [
      ["", "A refresh session is required."],
      ["smart_erp_refresh=expired-token", "The refresh session is invalid or expired."]
    ]) {
      const result = {};
      await authController.refresh({ headers: { cookie } }, {
        status(code) { result.status = code; return this; },
        setHeader(name, value) { result[name] = value; },
        json(body) { result.body = body; return this; }
      }, (error) => { throw error; });

      assert.equal(result.status, 401);
      assert.equal(result.body.error, expectedMessage);
      assert.match(result["Set-Cookie"], /Max-Age=0/);
      assert.equal(databaseQueried, Boolean(cookie));
    }
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

test("refresh token reuse is rejected when another request already consumed it", async () => {
  const originalTransaction = prisma.$transaction;
  const session = {
    id: "single-use-session",
    userId: "refresh-user",
    revokedAt: null,
    expiresAt: new Date(Date.now() + 60_000)
  };
  const user = {
    id: session.userId,
    email: "refresh.user@example.test",
    status: "active",
    mustChangePassword: false,
    role: { name: "Employee", slug: "employee", permissions: [] }
  };
  let consumed = false;
  let replacementCount = 0;
  try {
    prisma.$transaction = async (operation) => operation({
      refreshSession: {
        async findUnique() { return session; },
        async updateMany() {
          if (consumed) return { count: 0 };
          consumed = true;
          return { count: 1 };
        },
        async create() { replacementCount += 1; }
      },
      user: { async findUnique() { return user; } }
    });

    async function requestRefresh() {
      const result = {};
      await authController.refresh({ headers: { cookie: "smart_erp_refresh=single-use-token" } }, {
        status(code) { result.status = code; return this; },
        setHeader(name, value) { result[name] = value; },
        json(body) { result.body = body; return this; }
      }, (error) => { throw error; });
      return result;
    }
    const results = await Promise.all([requestRefresh(), requestRefresh()]);
    assert.equal(results.filter(({ status }) => status === undefined).length, 1);
    assert.equal(results.filter(({ status }) => status === 401).length, 1);
    assert.equal(replacementCount, 1);
    assert.ok(results.some((result) => /Max-Age=0/.test(result["Set-Cookie"] || "")));
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

test("refresh rate limiting skips missing cookies and remains separate from login", async () => {
  const originalTransaction = prisma.$transaction;
  const testApp = express();
  testApp.use(express.json());
  testApp.use("/api/auth", authRoutes);
  try {
    prisma.$transaction = async (operation) => operation({
      refreshSession: { async findUnique() { return null; } }
    });

    await withServer(async (port) => {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const response = await fetch(`http://127.0.0.1:${port}/api/auth/refresh`, { method: "POST" });
        assert.equal(response.status, 401);
      }

      for (let attempt = 0; attempt < 8; attempt += 1) {
        const response = await fetch(`http://127.0.0.1:${port}/api/auth/refresh`, {
          method: "POST",
          headers: { cookie: "smart_erp_refresh=invalid-token" }
        });
        assert.equal(response.status, 401);
      }
      const limited = await fetch(`http://127.0.0.1:${port}/api/auth/refresh`, {
        method: "POST",
        headers: { cookie: "smart_erp_refresh=invalid-token" }
      });
      assert.equal(limited.status, 429);
      assert.match((await limited.json()).error, /session refresh attempts/i);

      const login = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({})
      });
      assert.equal(login.status, 400);
    }, testApp);
  } finally {
    prisma.$transaction = originalTransaction;
  }
});

test("ERP dashboard, audit, and settings reject invalid or expired bearer tokens with 401", async () => {
  const expiredToken = jwt.sign(
    { tokenVersion: 0 },
    config.jwtSecret,
    {
      algorithm: "HS256",
      subject: "8a4c211e-df50-4a07-852c-3db8e91fba50",
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
      expiresIn: -1
    }
  );
  await withServer(async (port) => {
    for (const route of [
      "/api/erp/dashboard/dashboard",
      "/api/erp/audit",
      "/api/erp/settings"
    ]) {
      for (const token of ["invalid-token", expiredToken]) {
        const response = await fetch(`http://127.0.0.1:${port}${route}`, {
          headers: { authorization: `Bearer ${token}` }
        });
        assert.equal(response.status, 401, `${route} must reject invalid or expired tokens`);
      }
    }
  });
});

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
      "/api/erp/audit",
      "/api/erp/settings",
=======
<<<<<<< HEAD
=======
      "/api/erp/audit",
      "/api/erp/settings",
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
      "/api/tasks",
      "/api/notifications",
      "/api/admin/users"
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`);
      assert.equal(response.status, 401, `${route} should require authentication`);
    }
  });
});

<<<<<<< HEAD
=======
<<<<<<< HEAD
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
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
test("development frontend loopback origins can make credentialed API requests", async () => {
  await withServer(async (port) => {
    for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:5173"]) {
      const response = await fetch(`http://127.0.0.1:${port}/api/auth/not-found`, {
        method: "OPTIONS",
        headers: {
          origin,
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type"
        }
      });

      assert.equal(response.status, 204, origin);
      assert.equal(response.headers.get("access-control-allow-origin"), origin);
      assert.equal(response.headers.get("access-control-allow-credentials"), "true");
    }
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
