const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");
const { config } = require("../config/env");
const { prisma } = require("../config/database");
const {
  hashPassword,
  isValidPassword,
  isStrongRegistrationPassword,
  PASSWORD_POLICY_MESSAGE,
  REGISTRATION_PASSWORD_POLICY_MESSAGE
} = require("../services/passwordPolicy");

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,31}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_INCLUDE = {
  role: { include: { permissions: { include: { permission: true } } } }
};

function requestBody(req, res) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "A JSON request body is required." });
    return null;
  }
  return req.body;
}

function rolePermissions(role) {
  return role?.permissions?.map((entry) => entry.permission || entry).filter(Boolean) || [];
}

function isAllowedAdminDomain(user) {
  if (user?.role?.slug !== "administrator") return true;
  return user.email?.split("@").pop()?.toLowerCase() === config.adminEmailDomain;
}

function publicUser(user) {
  const permissions = rolePermissions(user.role)
    .map((permission) => `${permission.resource}:${permission.action}`);
  return {
    id: user.id,
    username: user.username || null,
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email,
    status: user.status,
    mustChangePassword: user.mustChangePassword === true,
    role: user.role ? { name: user.role.name, slug: user.role.slug } : null,
    permissions
  };
}

function issueToken(user) {
  return jwt.sign(
    { tokenVersion: user.tokenVersion || 0 },
    config.jwtSecret,
    {
      algorithm: "HS256",
      subject: user.id,
      expiresIn: config.jwtExpiresIn,
      issuer: config.jwtIssuer,
      audience: config.jwtAudience
    }
  );
}

async function register(req, res, next) {
  const body = requestBody(req, res);
  if (!body) return;

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : null;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body.password;
  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const legacyRegistration = typeof body.username === "string";

  if (username !== null && !USERNAME_PATTERN.test(username)) {
    return res.status(400).json({ error: "Username must be 3–32 characters using letters, numbers, underscores, or hyphens." });
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ error: PASSWORD_POLICY_MESSAGE });
  }
  if (!isStrongRegistrationPassword(password)) {
    return res.status(400).json({ error: REGISTRATION_PASSWORD_POLICY_MESSAGE });
  }
  if ((body.firstName !== undefined && typeof body.firstName !== "string")
    || (body.lastName !== undefined && typeof body.lastName !== "string")
    || firstName.length > 80
    || lastName.length > 80) {
    return res.status(400).json({ error: "First and last names must be text with at most 80 characters each." });
  }
  if (!legacyRegistration && !firstName) {
    return res.status(400).json({ error: "Enter your full name." });
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (!legacyRegistration && body.phone === undefined) {
    return res.status(400).json({ error: "Enter a valid phone number." });
  }
  if (body.phone !== undefined && (typeof body.phone !== "string" || phone.length > 40 || phoneDigits.length < 7 || phoneDigits.length > 15 || !/^\+?[0-9().\-\s]+$/.test(phone))) {
    return res.status(400).json({ error: "Enter a valid phone number." });
  }

  try {
    const employeeRole = await prisma.role.findUnique({ where: { slug: "employee" } });
    if (!employeeRole) {
      return res.status(503).json({ error: "Registration is unavailable until system roles have been seeded." });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username,
          firstName,
          lastName,
          email,
          passwordHash,
          roleId: employeeRole.id,
          status: "active"
        },
        include: ROLE_INCLUDE
      });
      await tx.employee.create({
        data: {
          employeeNumber: `EMP-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
          userId: created.id,
          phone: phone || null,
          employmentStatus: "active"
        }
      });
      return created;
    });

    return res.status(201).json({ user: publicUser(user), message: "Account created successfully." });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ error: "That username or email address is already registered." });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  const body = requestBody(req, res);
  if (!body) return;

  const identifier = typeof body.identifier === "string"
    ? body.identifier.trim().toLowerCase()
    : typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
  const password = body.password;

  if (!identifier || identifier.length > 254
    || typeof password !== "string"
    || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Enter a valid username/email and password." });
  }

  try {
    const ipAddress = (req.ip || req.socket?.remoteAddress || null)?.slice(0, 45);
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { username: identifier }] },
      include: ROLE_INCLUDE
    });
    if (user?.lockedUntil && user.lockedUntil > new Date()) {
      await prisma.loginAttempt.create({ data: { identifier, ipAddress, succeeded: false } });
      return res.status(423).json({ error: "The account is temporarily locked. Try again later." });
    }

    const failedWindow = new Date(Date.now() - 15 * 60 * 1000);
    const failedCount = await prisma.loginAttempt.count({
      where: { identifier, succeeded: false, attemptedAt: { gte: failedWindow } }
    });
    if (failedCount >= 5) {
      return res.status(429).json({ error: "Too many failed login attempts. Try again after 15 minutes." });
    }

    if (!user || user.status !== "active" || !user.role || !isAllowedAdminDomain(user)
      || !(await bcrypt.compare(password, user.passwordHash))) {
      await prisma.$transaction(async (tx) => {
        await tx.loginAttempt.create({ data: { identifier, ipAddress, succeeded: false } });
        if (user) {
          const nextCount = (user.failedLoginCount || 0) + 1;
          await tx.user.update({
            where: { id: user.id },
            data: {
              failedLoginCount: nextCount,
              lockedUntil: nextCount >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null
            }
          });
        }
      });
      return res.status(401).json({ error: "Username/email or password is incorrect." });
    }

    await prisma.loginAttempt.create({ data: { identifier, ipAddress, succeeded: true } });
    await prisma.auditLog.create({
      data: { actorId: user.id, actorRole: user.role?.slug || null, action: "auth.login", resource: "authentication", resourceId: user.id, metadata: { ipAddress } }
    });
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginCount: 0, lockedUntil: null }
    });
    const accessToken = issueToken({ ...updatedUser, role: user.role });
    await issueRefreshSession(updatedUser, res);
    return res.json({
      user: publicUser(user),
      token: accessToken
    });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    const result = await prisma.user.updateMany({
      where: { id: req.user.id, tokenVersion: req.authTokenVersion },
      data: { tokenVersion: { increment: 1 } }
    });
    if (result.count !== 1) {
      return res.status(401).json({ error: "The access token is invalid or expired." });
    }
    await prisma.auditLog.create({
      data: { actorId: req.user.id, actorRole: req.user.role?.slug || null, action: "auth.logout", resource: "authentication", resourceId: req.user.id }
    });
    await prisma.refreshSession.updateMany({
      where: { userId: req.user.id, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    res.setHeader("Set-Cookie", "smart_erp_refresh=; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=0");
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

function getCurrentUser(req, res) {
  return res.json({ user: publicUser(req.user) });
}

async function changePassword(req, res, next) {
  const body = requestBody(req, res);
  if (!body) return;
  const { currentPassword, newPassword } = body;

  if (typeof currentPassword !== "string" || Buffer.byteLength(currentPassword, "utf8") > 72) {
    return res.status(400).json({ error: "Enter your current password." });
  }
  if (!isValidPassword(newPassword)) {
    return res.status(400).json({ error: PASSWORD_POLICY_MESSAGE });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      return res.status(400).json({ error: "Choose a new password different from your current password." });
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: { id: user.id, tokenVersion: req.authTokenVersion },
        data: {
          passwordHash,
          mustChangePassword: false,
          tokenVersion: { increment: 1 },
          failedLoginCount: 0,
          lockedUntil: null
        }
      });
      if (result.count !== 1) {
        throw Object.assign(new Error("Your session has expired. Sign in again."), { status: 401 });
      }
      await tx.refreshSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() }
      });
    });
    return res.json({ message: "Password changed. Sign in again with your new password." });
  } catch (error) {
    return next(error);
  }
}

function refreshTokenValue() {
  return crypto.randomBytes(48).toString("base64url");
}

function tokenHash(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function issueRefreshSession(user, res) {
  const refreshToken = refreshTokenValue();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.refreshSession.create({
    data: { userId: user.id, tokenHash: tokenHash(refreshToken), expiresAt }
  });
  const secure = config.nodeEnv === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `smart_erp_refresh=${refreshToken}; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=2592000${secure}`);
  return refreshToken;
}

async function getNotificationPreferences(req, res, next) {
  try {
    const preference = await prisma.notificationPreference.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id },
      update: {},
      select: { emailEnabled: true, taskEnabled: true, securityEnabled: true }
    });
    res.json({ preference });
  } catch (error) { next(error); }
}

async function updateNotificationPreferences(req, res, next) {
  const body = requestBody(req, res);
  if (!body) return;
  const allowed = ["emailEnabled", "taskEnabled", "securityEnabled"];
  const unknown = Object.keys(body).find((key) => !allowed.includes(key));
  if (unknown) return res.status(400).json({ error: `Unsupported field: ${unknown}.` });
  const data = {};
  for (const key of allowed) {
    if (body[key] !== undefined) {
      if (typeof body[key] !== "boolean") return res.status(400).json({ error: `${key} must be true or false.` });
      data[key] = body[key];
    }
  }
  if (Object.keys(data).length === 0) return res.status(400).json({ error: "At least one preference is required." });
  try {
    const preference = await prisma.notificationPreference.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, ...data },
      update: data,
      select: { emailEnabled: true, taskEnabled: true, securityEnabled: true }
    });
    res.json({ preference });
  } catch (error) { next(error); }
}

async function forgotPassword(req, res, next) {
  const body = requestBody(req, res);
  if (!body) return;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && user.status === "active") {
      const resetToken = refreshTokenValue();
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, OR: [{ usedAt: { not: null } }, { expiresAt: { lt: new Date() } }] } });
      await prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: tokenHash(resetToken), expiresAt: new Date(Date.now() + 30 * 60 * 1000) }
      });
      if (config.smtpHost && config.smtpUser && config.smtpPass && config.smtpFrom) {
        const transporter = nodemailer.createTransport({
          host: config.smtpHost,
          port: config.smtpPort,
          secure: config.smtpSecure,
          auth: { user: config.smtpUser, pass: config.smtpPass }
        });
        const resetUrl = `${config.clientOrigin}/reset-password?token=${encodeURIComponent(resetToken)}`;
        await transporter.sendMail({
          from: config.smtpFrom,
          to: user.email,
          subject: "Smart ERP password reset",
          text: `Reset your Smart ERP password using this link: ${resetUrl}\nThe link expires in 30 minutes.`,
          html: `<p>Reset your Smart ERP password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 30 minutes.</p>`
        });
      }
    }
    return res.json({ message: "If the account exists, password reset instructions have been prepared." });
  } catch (error) { return next(error); }
}

async function resetPassword(req, res, next) {
  const body = requestBody(req, res);
  if (!body) return;
  const token = typeof body.token === "string" ? body.token : "";
  const newPassword = body.newPassword;
  if (!token || token.length > 200) return res.status(400).json({ error: "A valid password reset token is required." });
  if (!isValidPassword(newPassword)) {
    return res.status(400).json({ error: PASSWORD_POLICY_MESSAGE });
  }
  try {
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: tokenHash(token) } });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      return res.status(400).json({ error: "The password reset token is invalid or expired." });
    }
    const user = await prisma.user.findUnique({ where: { id: record.userId } });
    if (!user || user.status !== "active") return res.status(400).json({ error: "The password reset token is invalid." });
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false, tokenVersion: { increment: 1 } }
      });
      await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      await tx.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
      await tx.refreshSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    });
    return res.json({ message: "Password reset successfully. Sign in with your new password." });
  } catch (error) { return next(error); }
}

async function refresh(req, res, next) {
  let token = "";
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/(?:^|;\s*)smart_erp_refresh=([^;]+)/);
  if (match) token = decodeURIComponent(match[1]);
  if (!token) return res.status(401).json({ error: "A refresh session is required." });
  try {
    const session = await prisma.refreshSession.findUnique({ where: { tokenHash: tokenHash(token) } });
    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return res.status(401).json({ error: "The refresh session is invalid or expired." });
    }
    const user = await prisma.user.findUnique({ where: { id: session.userId }, include: ROLE_INCLUDE });
    if (!user || user.status !== "active" || !user.role) return res.status(401).json({ error: "The refresh session is invalid." });
    await prisma.refreshSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    const accessToken = issueToken(user);
    await issueRefreshSession(user, res);
    return res.json({ user: publicUser(user), token: accessToken });
  } catch (error) { return next(error); }
}

module.exports = { register, login, logout, getCurrentUser, changePassword, forgotPassword, resetPassword, refresh, getNotificationPreferences, updateNotificationPreferences, publicUser };
