const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const bcrypt = require("bcryptjs");
const authController = require("../src/controllers/auth.controller");
const {
  hashPassword,
  isValidPassword,
  isStrongRegistrationPassword,
  PASSWORD_POLICY_MESSAGE,
  REGISTRATION_PASSWORD_POLICY_MESSAGE
} = require("../src/services/passwordPolicy");

const VALID_PASSWORDS = ["abc123", "123456", "abcdef", "ABCDEF", "Ab12!x", "test@12", "abcdefghijkl"];
const INVALID_PASSWORDS = ["abc12", "abcdefghijklm", "abc 123", "", "     "];

test("backend accepts all specified password examples and rejects invalid values", () => {
  for (const password of VALID_PASSWORDS) assert.equal(isValidPassword(password), true, password);
  for (const password of INVALID_PASSWORDS) assert.equal(isValidPassword(password), false, JSON.stringify(password));
});

test("public registration requires a strong password without changing existing password compatibility", () => {
  for (const password of ["SmartErp1!", "Finance#2026", "Worker99$"]) {
    assert.equal(isStrongRegistrationPassword(password), true, password);
  }
  for (const password of ["abc123", "abcdefgh1!", "ABCDEFGH1!", "Abcdefg1", "Smart erp1!", "éSmartErp1!"]) {
    assert.equal(isStrongRegistrationPassword(password), false, password);
  }
  assert.equal(isValidPassword("123456"), true);
});

test("registration, password change, and reset reject invalid passwords with HTTP 400", async () => {
  const app = express();
  app.use(express.json());
  app.post("/register", authController.register);
  app.post("/change", authController.changePassword);
  app.post("/reset", authController.resetPassword);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const port = server.address().port;
    const requests = [
      ["/register", { username: "valid_user", email: "person@example.com", password: "abc12" }],
      ["/change", { currentPassword: "Current123!", newPassword: "abc 123" }],
      ["/reset", { token: "valid-looking-token", newPassword: "abcdefghijklm" }]
    ];
    for (const [route, body] of requests) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      assert.equal(response.status, 400, route);
      assert.equal((await response.json()).error, PASSWORD_POLICY_MESSAGE, route);
    }
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("registration rejects a weak password that meets only the legacy password policy", async () => {
  const result = {};
  await authController.register({
    body: {
      username: "valid_user",
      email: "person@example.com",
      password: "abc123"
    }
  }, {
    status(code) { result.status = code; return this; },
    json(body) { result.body = body; return this; }
  }, (error) => { throw error; });

  assert.equal(result.status, 400);
  assert.equal(result.body.error, REGISTRATION_PASSWORD_POLICY_MESSAGE);
});

test("new passwords are bcrypt-hashed and existing password hashes remain usable", async () => {
  const password = "abc123";
  const passwordHash = await hashPassword(password);
  assert.notEqual(passwordHash, password);
  assert.equal(await bcrypt.compare(password, passwordHash), true);

  const existingPassword = "Local-Test-Password1!";
  const existingHash = await bcrypt.hash(existingPassword, 12);
  assert.equal(await bcrypt.compare(existingPassword, existingHash), true);
});
