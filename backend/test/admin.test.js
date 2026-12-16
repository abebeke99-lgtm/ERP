const test = require("node:test");
const assert = require("node:assert/strict");
const admin = require("../src/controllers/admin.controller");
const { PASSWORD_POLICY_MESSAGE } = require("../src/services/passwordPolicy");
const { disconnectDatabase } = require("../src/config/database");

async function call(handler, body, params = {}) {
  const result = {};
  const req = { body, params, query: {}, get: () => undefined };
  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(payload) {
      result.body = payload;
      return this;
    },
    end() {
      result.ended = true;
      return this;
    }
  };
  await handler(req, res, (error) => { result.error = error; });
  return result;
}

test("admin role creation rejects custom slugs that collide with application routes", async () => {
  const result = await call(admin.createRole, { name: "Dashboard Team", slug: "dashboard" });
  assert.equal(result.error.status, 409);
  assert.match(result.error.message, /reserved/);
});

test("admin user creation rejects weak passwords before database access", async () => {
  const result = await call(admin.createUser, {
    username: "new_user",
    firstName: "New",
    lastName: "User",
    email: "new.user@example.com",
    password: "Weak",
    role: "not-a-role"
  });
  assert.equal(result.error.status, 400);
  assert.equal(result.error.message, PASSWORD_POLICY_MESSAGE);
});

test("admin user creation and password reset reject invalid passwords with the shared message", async () => {
  const createResult = await call(admin.createUser, {
    username: "new_user",
    firstName: "New",
    lastName: "User",
    email: "new.user@example.com",
    password: "abcdefghijklm",
    role: "not-a-role"
  });
  assert.equal(createResult.error.status, 400);
  assert.equal(createResult.error.message, PASSWORD_POLICY_MESSAGE);

  const resetResult = await call(admin.resetUserPassword, { password: "abc 123" }, {
    id: "8a4c211e-df50-4a07-852c-3db8e91fba50"
  });
  assert.equal(resetResult.error.status, 400);
  assert.equal(resetResult.error.message, PASSWORD_POLICY_MESSAGE);
});

test("admin permission creation rejects unsupported actions before database access", async () => {
  const result = await call(admin.createPermission, {
    resource: "finance",
    action: "impersonate"
  });
  assert.equal(result.error.status, 400);
  assert.match(result.error.message, /action is invalid/);
});

test.after(async () => {
  await disconnectDatabase();
});
