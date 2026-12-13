const test = require("node:test");
const assert = require("node:assert/strict");
const admin = require("../src/controllers/admin.controller");
const { disconnectDatabase } = require("../src/config/database");

async function call(handler, body) {
  const result = {};
  const req = { body, params: {}, query: {}, get: () => undefined };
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
  assert.match(result.error.message, /Password must/);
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
