const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

test("demo admin seed and username/email login use bcrypt credentials", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "smart-erp-auth-"));
  const previous = {
    databasePath: process.env.ERP_DB_PATH,
    adminPassword: process.env.ERP_ADMIN_SEED_PASSWORD,
    seedPassword: process.env.ERP_SEED_PASSWORD,
    nodeEnv: process.env.NODE_ENV
  };
  process.env.ERP_DB_PATH = path.join(directory, "erp.sqlite");
  process.env.ERP_ADMIN_SEED_PASSWORD = "Admin@123";
  delete process.env.ERP_SEED_PASSWORD;
  process.env.NODE_ENV = "test";

  const { app, db, seedDemoAdmin, seedUsers, startServer } = require("../server");
  let server;
  try {
    await seedUsers();
    await seedDemoAdmin();
    await seedDemoAdmin();

    const admin = db.prepare("SELECT id, email, username, role, password_hash FROM users WHERE username = ?").get("admin");
    assert.equal(admin.email, "admin@smarterp.com");
    assert.equal(admin.role, "admin");
    assert.match(admin.password_hash, /^\$2[aby]\$/);
    assert.equal(await bcrypt.compare("Admin@123", admin.password_hash), true);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM users WHERE username = ?").get("admin").count, 1);

    server = await startServer(0);
    const origin = `http://127.0.0.1:${server.address().port}`;
    const missingFields = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "admin" })
    });
    assert.equal(missingFields.status, 400);

    const wrongPassword = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "admin", password: "wrongpass" })
    });
    assert.equal(wrongPassword.status, 401);

    const login = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "  ADMIN  ", password: "Admin@123" })
    });
    assert.equal(login.status, 200);
    const loginData = await login.json();
    assert.equal(loginData.user.username, "admin");
    assert.ok(loginData.token);

    const emailLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: " ADMIN@SMARTERP.COM ", password: "Admin@123" })
    });
    assert.equal(emailLogin.status, 200);

    const createdUser = await fetch(`${origin}/api/users`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${loginData.token}`
      },
      body: JSON.stringify({
        name: "Test Employee",
        email: "staff@example.com",
        role: "Employee",
        password: "StaffPass1!"
      })
    });
    assert.equal(createdUser.status, 201);
    const staff = db.prepare("SELECT username, password_hash FROM users WHERE email = ?").get("staff@example.com");
    assert.equal(staff.username, "staff");
    assert.equal(await bcrypt.compare("StaffPass1!", staff.password_hash), true);

    const legacyId = crypto.randomUUID();
    const legacyPassword = "Legacy123!";
    const salt = crypto.randomBytes(16);
    const legacyHash = `${salt.toString("hex")}:${crypto.scryptSync(legacyPassword, salt, 64).toString("hex")}`;
    db.prepare(`
      INSERT INTO users (id, name, email, username, role, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(legacyId, "Legacy Employee", "legacy@example.com", "legacy", "Employee", legacyHash, new Date().toISOString());
    const legacyLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier: "legacy", password: legacyPassword })
    });
    assert.equal(legacyLogin.status, 200);
    const migratedHash = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(legacyId).password_hash;
    assert.match(migratedHash, /^\$2[aby]\$/);
    assert.equal(await bcrypt.compare(legacyPassword, migratedHash), true);
  } finally {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
    db.close();
    if (previous.databasePath === undefined) delete process.env.ERP_DB_PATH;
    else process.env.ERP_DB_PATH = previous.databasePath;
    if (previous.adminPassword === undefined) delete process.env.ERP_ADMIN_SEED_PASSWORD;
    else process.env.ERP_ADMIN_SEED_PASSWORD = previous.adminPassword;
    if (previous.seedPassword === undefined) delete process.env.ERP_SEED_PASSWORD;
    else process.env.ERP_SEED_PASSWORD = previous.seedPassword;
    if (previous.nodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous.nodeEnv;
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
