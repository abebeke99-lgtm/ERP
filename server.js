"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const ERP_DATA = require("./modules.js");

const PORT = Number(process.env.PORT || 3000);
const DATABASE_PATH = process.env.ERP_DB_PATH || path.join(__dirname, "data", "erp.sqlite");
const FRONTEND_DIST_PATH = path.join(__dirname, "frontend", "dist");
const FRONTEND_INDEX_PATH = path.join(FRONTEND_DIST_PATH, "index.html");
const API_ORIGIN = new URL(process.env.ERP_API_ORIGIN || "http://localhost:5000").origin;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const PASSWORD_POLICY_MESSAGE = "Password must be between 6 and 12 characters and must not contain spaces.";
const allowedStatuses = new Set([
  "Draft",
  "Submitted",
  "Pending Approval",
  "Approved",
  "Rejected",
  "Completed",
  "Paid",
  "Cancelled",
  "Needs Review"
]);

fs.mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

const db = new DatabaseSync(DATABASE_PATH);
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    role TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    module TEXT NOT NULL,
    title TEXT NOT NULL,
    reference TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Draft',
    amount REAL,
    description TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    actor_id TEXT NOT NULL REFERENCES users(id),
    actor_name TEXT NOT NULL,
    action TEXT NOT NULL,
    module TEXT NOT NULL,
    record_id TEXT,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS records_role_module_updated
    ON records (role, module, updated_at DESC);
  CREATE INDEX IF NOT EXISTS audit_logs_role_created
    ON audit_logs (role, created_at DESC);
  CREATE INDEX IF NOT EXISTS sessions_expires_at
    ON sessions (expires_at);
`);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function hashPassword(password, salt = crypto.randomBytes(16)) {
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

function verifyPassword(password, storedHash) {
  const [saltHex, hashHex] = storedHash.split(":");
  if (!saltHex || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function isValidPassword(password) {
  return typeof password === "string" && /^[^\s]{6,12}$/.test(password);
}

function seedUsers() {
  const accounts = [
    ["ERP Administrator", "admin@smarterp.local", "Administrator"],
    ["Internal Auditor", "auditor@smarterp.local", "Auditor"],
    ["HR Manager", "hr@smarterp.local", "HR Manager"],
    ["Store Keeper", "store@smarterp.local", "Store Keeper"],
    ["Procurement Officer", "procurement@smarterp.local", "Procurement Officer"],
    ["Sales Officer", "sales@smarterp.local", "Sales Officer"],
    ["Employee", "employee@smarterp.local", "Employee"]
  ];
  const insert = db.prepare(`
    INSERT INTO users (id, name, email, role, password_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get().count;
    if (existing > 0) {
      db.exec("COMMIT");
      return;
    }

    const seedPassword = process.env.ERP_SEED_PASSWORD || "ChangeMe123!";
    if (!isValidPassword(seedPassword)) {
      throw new Error(PASSWORD_POLICY_MESSAGE);
    }

    for (const [name, email, role] of accounts) {
      if (!ERP_DATA[role]) throw new Error(`Unknown seed role: ${role}`);
      insert.run(crypto.randomUUID(), name, email, role, hashPassword(seedPassword), now);
    }
    db.exec("COMMIT");
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch (rollbackError) {
      throw new AggregateError(
        [error, rollbackError],
        "User seeding failed and the SQLite transaction could not be rolled back."
      );
    }
    throw error;
  }

  console.log("Created seven local demo accounts. Set ERP_SEED_PASSWORD before first startup to change their shared password.");
}

const app = express();
app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      "script-src": ["'self'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:"],
      "connect-src": ["'self'", API_ORIGIN]
    }
  }
}));
app.use(express.urlencoded({ extended: false, limit: "64kb" }));
app.use(express.json({ limit: "64kb" }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again in 15 minutes." }
});

function requireAuth(req, _res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer ([A-Fa-f0-9]{64})$/);
  if (!match) return next(new HttpError(401, "Please sign in to continue."));

  const tokenHash = crypto.createHash("sha256").update(match[1]).digest("hex");
  const session = db.prepare(`
    SELECT users.id, users.name, users.email, users.role, users.active, sessions.expires_at
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
  `).get(tokenHash);

  if (!session || !session.active || Date.parse(session.expires_at) <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return next(new HttpError(401, "Your session has expired. Please sign in again."));
  }

  req.user = session;
  req.tokenHash = tokenHash;
  next();
}

function requireAdministrator(req, _res, next) {
  if (req.user.role !== "Administrator") return next(new HttpError(403, "Administrator access is required."));
  next();
}

function requireModule(req, _res, next) {
  const moduleName = req.params.module;
  const roleData = ERP_DATA[req.user.role];
  if (!roleData || !roleData.menu.some(([name]) => name === moduleName)) {
    return next(new HttpError(403, "This role cannot access that module."));
  }
  req.moduleName = moduleName;
  next();
}

function requireWritableRole(req, _res, next) {
  if (req.user.role === "Auditor") return next(new HttpError(403, "Auditor access is read-only."));
  next();
}

function writeAudit(user, action, moduleName, recordId, message) {
  db.prepare(`
    INSERT INTO audit_logs (id, role, actor_id, actor_name, action, module, record_id, message, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    user.role,
    user.id,
    user.name,
    action,
    moduleName,
    recordId || null,
    message,
    new Date().toISOString()
  );
}

function cleanText(value, field, maxLength, required = false) {
  if (value === undefined || value === null) {
    if (required) throw new HttpError(400, `${field} is required.`);
    return "";
  }
  if (typeof value !== "string") throw new HttpError(400, `${field} must be text.`);
  const cleaned = value.trim();
  if (required && !cleaned) throw new HttpError(400, `${field} is required.`);
  if (cleaned.length > maxLength) throw new HttpError(400, `${field} must be ${maxLength} characters or fewer.`);
  return cleaned;
}

function recordValues(body, current = null) {
  const title = body.title === undefined && current ? current.title : cleanText(body.title, "Title", 160, true);
  const reference = body.reference === undefined && current ? current.reference : cleanText(body.reference, "Reference", 64);
  const status = body.status === undefined && current ? current.status : cleanText(body.status || "Draft", "Status", 40, true);
  const description = body.description === undefined && current ? current.description : cleanText(body.description, "Description", 2000);
  const details = body.details === undefined && current ? current.details : cleanText(body.details, "Details", 5000);
  let amount = current ? current.amount : null;

  if (body.amount !== undefined) {
    if (body.amount === "" || body.amount === null) {
      amount = null;
    } else {
      amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount < 0 || amount > 99999999999) {
        throw new HttpError(400, "Amount must be a non-negative number within the supported range.");
      }
    }
  }

  if (!allowedStatuses.has(status)) throw new HttpError(400, "Choose a valid record status.");
  return { title, reference, status, amount, description, details };
}

function serializeRecord(row) {
  return {
    ...row,
    amount: row.amount === null ? null : Number(row.amount)
  };
}

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/auth/login", loginLimiter, (req, res, next) => {
  try {
    const email = cleanText(req.body?.email, "Email", 254, true).toLowerCase();
    const password = req.body?.password;
    if (typeof password !== "string" || password.length > 256) {
      throw new HttpError(400, "Enter a valid email address and password.");
    }

    const user = db.prepare(`
      SELECT id, name, email, role, password_hash, active
      FROM users
      WHERE email = ?
    `).get(email);

    if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
      throw new HttpError(401, "Email or password is incorrect.");
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now.toISOString());
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .run(tokenHash, user.id, expiresAt, now.toISOString());
    writeAudit({ ...user }, "signed_in", "Authentication", null, `${user.name} signed in`);

    res.json({
      token,
      expiresAt,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/logout", requireAuth, (req, res, next) => {
  try {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(req.tokenHash);
    writeAudit(req.user, "signed_out", "Authentication", null, `${req.user.name} signed out`);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({
    user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role },
    expiresAt: req.user.expires_at
  });
});

app.get("/api/dashboard", requireAuth, (req, res, next) => {
  try {
    const roleData = ERP_DATA[req.user.role];
    if (!roleData) throw new HttpError(403, "Your account has no configured dashboard role.");
    const activity = db.prepare(`
      SELECT actor_name, action, module, message, created_at
      FROM audit_logs
      WHERE role = ?
      ORDER BY created_at DESC
      LIMIT 8
    `).all(req.user.role);
    res.json({
      role: req.user.role,
      cards: roleData.cards,
      activity: activity.map((item) => ({
        ...item,
        label: item.message
      }))
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/modules/:module/records", requireAuth, requireModule, (req, res, next) => {
  try {
    const rows = req.user.role === "Employee"
      ? db.prepare(`
          SELECT * FROM records
          WHERE role = ? AND module = ? AND created_by = ?
          ORDER BY updated_at DESC LIMIT 200
        `).all(req.user.role, req.moduleName, req.user.id)
      : db.prepare(`
          SELECT * FROM records
          WHERE role = ? AND module = ?
          ORDER BY updated_at DESC LIMIT 200
        `).all(req.user.role, req.moduleName);
    res.json({ records: rows.map(serializeRecord) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/modules/:module/records", requireAuth, requireModule, requireWritableRole, (req, res, next) => {
  try {
    const values = recordValues(req.body || {});
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO records (
        id, role, module, title, reference, status, amount, description, details,
        created_by, updated_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      req.user.role,
      req.moduleName,
      values.title,
      values.reference,
      values.status,
      values.amount,
      values.description,
      values.details,
      req.user.id,
      req.user.id,
      now,
      now
    );
    writeAudit(req.user, "created", req.moduleName, id, `${req.moduleName}: ${values.title} created`);
    res.status(201).json({
      record: serializeRecord(db.prepare("SELECT * FROM records WHERE id = ?").get(id))
    });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/modules/:module/records/:id", requireAuth, requireModule, requireWritableRole, (req, res, next) => {
  try {
    const current = db.prepare(`
      SELECT * FROM records
      WHERE id = ? AND role = ? AND module = ?
    `).get(req.params.id, req.user.role, req.moduleName);
    if (!current || (req.user.role === "Employee" && current.created_by !== req.user.id)) {
      throw new HttpError(404, "Record not found.");
    }

    const values = recordValues(req.body || {}, current);
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE records
      SET title = ?, reference = ?, status = ?, amount = ?, description = ?, details = ?,
          updated_by = ?, updated_at = ?
      WHERE id = ?
    `).run(
      values.title,
      values.reference,
      values.status,
      values.amount,
      values.description,
      values.details,
      req.user.id,
      now,
      current.id
    );
    writeAudit(req.user, "updated", req.moduleName, current.id, `${req.moduleName}: ${values.title} updated`);
    res.json({
      record: serializeRecord(db.prepare("SELECT * FROM records WHERE id = ?").get(current.id))
    });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/modules/:module/records/:id", requireAuth, requireModule, requireWritableRole, (req, res, next) => {
  try {
    const record = db.prepare(`
      SELECT * FROM records
      WHERE id = ? AND role = ? AND module = ?
    `).get(req.params.id, req.user.role, req.moduleName);
    if (!record || (req.user.role === "Employee" && record.created_by !== req.user.id)) {
      throw new HttpError(404, "Record not found.");
    }

    db.prepare("DELETE FROM records WHERE id = ?").run(record.id);
    writeAudit(req.user, "deleted", req.moduleName, record.id, `${req.moduleName}: ${record.title} deleted`);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/users", requireAuth, requireAdministrator, (_req, res, next) => {
  try {
    const users = db.prepare(`
      SELECT id, name, email, role, active, created_at
      FROM users
      ORDER BY name COLLATE NOCASE
    `).all();
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

app.post("/api/users", requireAuth, requireAdministrator, requireWritableRole, (req, res, next) => {
  try {
    const name = cleanText(req.body?.name, "Name", 120, true);
    const email = cleanText(req.body?.email, "Email", 254, true).toLowerCase();
    const role = cleanText(req.body?.role, "Role", 80, true);
    const password = req.body?.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
    if (!ERP_DATA[role]) throw new HttpError(400, "Choose a valid role.");
    if (!isValidPassword(password)) {
      throw new HttpError(400, PASSWORD_POLICY_MESSAGE);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    try {
      db.prepare(`
        INSERT INTO users (id, name, email, role, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, name, email, role, hashPassword(password), now);
    } catch (error) {
      if (String(error.message).includes("UNIQUE")) throw new HttpError(409, "That email address already has an account.");
      throw error;
    }

    writeAudit(req.user, "created", "User Management", id, `Account created for ${email}`);
    res.status(201).json({
      user: db.prepare("SELECT id, name, email, role, active, created_at FROM users WHERE id = ?").get(id)
    });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/users/:id", requireAuth, requireAdministrator, requireWritableRole, (req, res, next) => {
  try {
    const user = db.prepare("SELECT id, name, email, role, active FROM users WHERE id = ?").get(req.params.id);
    if (!user) throw new HttpError(404, "User account not found.");
    if (user.id === req.user.id && req.body?.active === false) {
      throw new HttpError(400, "You cannot deactivate your own account.");
    }

    const name = req.body?.name === undefined ? user.name : cleanText(req.body.name, "Name", 120, true);
    const role = req.body?.role === undefined ? user.role : cleanText(req.body.role, "Role", 80, true);
    if (!ERP_DATA[role]) throw new HttpError(400, "Choose a valid role.");
    const active = req.body?.active === undefined ? user.active : Number(Boolean(req.body.active));
    db.prepare("UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?")
      .run(name, role, active, user.id);
    if (!active) db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    writeAudit(req.user, "updated", "User Management", user.id, `Account updated for ${user.email}`);
    res.json({
      user: db.prepare("SELECT id, name, email, role, active, created_at FROM users WHERE id = ?").get(user.id)
    });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/users/:id", requireAuth, requireAdministrator, requireWritableRole, (req, res, next) => {
  try {
    if (req.params.id === req.user.id) throw new HttpError(400, "You cannot deactivate your own account.");
    const user = db.prepare("SELECT id, email, active FROM users WHERE id = ?").get(req.params.id);
    if (!user) throw new HttpError(404, "User account not found.");
    db.prepare("UPDATE users SET active = 0 WHERE id = ?").run(user.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    writeAudit(req.user, "deactivated", "User Management", user.id, `Account deactivated for ${user.email}`);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.use("/api", (_req, _res, next) => next(new HttpError(404, "API endpoint not found.")));
app.use(express.static(FRONTEND_DIST_PATH, {
  index: false,
  fallthrough: true,
  setHeaders(res, filePath) {
    if (path.extname(filePath).toLowerCase() === ".js") {
      res.type("application/javascript");
    }
  }
}));
app.get(["/", "/index.html"], (_req, res, next) => {
  res.sendFile(FRONTEND_INDEX_PATH, (error) => {
    if (error) next(error);
  });
});
app.use((req, res, next) => {
  if ((req.method === "GET" || req.method === "HEAD")
    && req.accepts("html")
    && !path.extname(req.path)) {
    return res.sendFile(FRONTEND_INDEX_PATH, (error) => {
      if (error) next(error);
    });
  }
  if ((req.method === "GET" || req.method === "HEAD")
    && /\.(?:m?js|css)$/i.test(req.path)) {
    return res.status(404).type("text/plain").send("Static asset not found.");
  }
  if (req.method === "GET" && !path.extname(req.path)) return next(new HttpError(404, "Page not found."));
  next(new HttpError(404, "Not found."));
});

app.use((error, _req, res, _next) => {
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status >= 500 ? "An unexpected server error occurred." : error.message
  });
});

if (require.main === module) {
  async function startServer() {
    seedUsers();
    const server = app.listen(PORT);
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    console.log(`Smart ERP running at http://localhost:${PORT}`);
    if (!process.env.ERP_SEED_PASSWORD) {
      console.log("Local demo login: admin@smarterp.local / ChangeMe123!");
    }

    for (const signal of ["SIGINT", "SIGTERM"]) {
      process.on(signal, () => {
        server.close(() => {
          db.close();
          process.exit(0);
        });
      });
    }
  }

  startServer().catch((error) => {
    console.error("Unable to start Smart ERP.", error);
    try {
      db.close();
    } catch (closeError) {
      console.error("Unable to close the SQLite database after startup failed.", closeError);
    }
    process.exitCode = 1;
  });
}

module.exports = { app, db };
