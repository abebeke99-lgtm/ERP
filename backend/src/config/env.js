const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL,
  directUrl: process.env.DIRECT_URL,
  databaseName: process.env.DATABASE_NAME || "smart_erp",
  adminEmailDomain: (process.env.ADMIN_EMAIL_DOMAIN || "gmail.com").trim().toLowerCase(),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "15m",
  jwtIssuer: "smart-erp-api",
  jwtAudience: "smart-erp-client",
  clientOrigin: process.env.FRONTEND_URL || process.env.CLIENT_ORIGIN || "http://localhost:5173",
  clientOrigins: [],
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  smtpFrom: process.env.SMTP_FROM
};

config.clientOrigins = [...new Set([
  config.clientOrigin,
  ...(config.nodeEnv === "development"
<<<<<<< HEAD
    ? ["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:5173"]
=======
<<<<<<< HEAD
    ? ["http://localhost:3000", "http://127.0.0.1:3000"]
=======
    ? ["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:5173"]
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    : [])
])];

function assertPostgresUrl(value, name) {
  if (!value || !value.trim()) {
    throw new Error(`${name} is required. Set it in backend/.env.`);
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid PostgreSQL connection URL.`);
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error(`${name} must use the postgres:// or postgresql:// scheme.`);
  }
  if (url.searchParams.get("sslmode") !== "require") {
    throw new Error(`${name} must require SSL by including sslmode=require.`);
  }
  if (/YOUR_|REPLACE_WITH|<[^>]+>/i.test(value)) {
    throw new Error(`${name} still contains a placeholder. Set the real connection URL in backend/.env.`);
  }
}

function assertDatabaseConfig() {
  assertPostgresUrl(config.databaseUrl, "DATABASE_URL");
  assertPostgresUrl(config.directUrl, "DIRECT_URL");
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(config.databaseName)) {
    throw new Error("DATABASE_NAME must be a valid PostgreSQL database name.");
  }
  for (const [name, value] of [
    ["DATABASE_URL", config.databaseUrl],
    ["DIRECT_URL", config.directUrl]
  ]) {
    const databasePath = decodeURIComponent(new URL(value).pathname.replace(/^\/+/, ""));
    if (databasePath !== config.databaseName) {
      throw new Error(`${name} must point to the configured DATABASE_NAME.`);
    }
  }
}

function assertRequiredConfig() {
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }
  assertDatabaseConfig();
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }
  if (!/^\d+[smhd]$/.test(config.jwtExpiresIn)) {
    throw new Error("JWT_EXPIRES_IN must be a duration such as 15m, 1h, or 1d.");
  }
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(config.adminEmailDomain)) {
    throw new Error("ADMIN_EMAIL_DOMAIN must be a valid email domain.");
  }
}

module.exports = { config, assertDatabaseConfig, assertRequiredConfig };
