const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const app = require("../src/app");
const { config } = require("../src/config/env");
const { disconnectDatabase } = require("../src/config/database");
const { requireAuth } = require("../src/middleware/auth");
const { authorize, authorizePermissions } = require("../src/middleware/authorize");
const { hashPassword, isValidPassword } = require("../src/services/passwordPolicy");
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

async function withServer(run) {
  const server = app.listen(0, "127.0.0.1");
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

test("password policy stores bcrypt hashes rather than plaintext", async () => {
  const password = "Local-Test-Password1!";
  assert.equal(isValidPassword(password), true);
  const hash = await hashPassword(password);
  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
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

test("auth endpoints validate registration and protect profile and task routes", async () => {
  await withServer(async (port) => {
    const registration = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "x", email: "person@example.com", password: "Weak" })
    });
    assert.equal(registration.status, 400);
    assert.match((await registration.json()).error, /Username/);

    for (const route of [
      "/api/auth/me",
      "/api/tasks",
      "/api/notifications",
      "/api/admin/users"
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`);
      assert.equal(response.status, 401, `${route} should require authentication`);
    }
  });
});

test("database health aliases return unavailable when PostgreSQL cannot answer a real query", async () => {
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
  });
});

test.after(async () => {
  await disconnectDatabase();
});
