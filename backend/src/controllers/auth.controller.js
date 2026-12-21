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
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;
const PASSWORD_RESET_MESSAGE = "If the account exists, reset instructions will be emailed when delivery is available. If no email arrives, contact your system administrator.";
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
}

function isAllowedAdminDomain(user) {
  if (user?.role?.slug !== "administrator") return true;
  return user.email?.split("@").pop()?.toLowerCase() === config.adminEmailDomain;
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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

<<<<<<< HEAD
    if (!user || user.status !== "active" || !user.role
=======
<<<<<<< HEAD
    if (!user || user.status !== "active" || !user.role || !isAllowedAdminDomain(user)
=======
    if (!user || user.status !== "active" || !user.role
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
    clearRefreshCookie(res);
=======
<<<<<<< HEAD
    res.setHeader("Set-Cookie", "smart_erp_refresh=; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=0");
=======
    clearRefreshCookie(res);
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
  const isForcedChange = req.user?.mustChangePassword === true;

  if (!isForcedChange && (typeof currentPassword !== "string" || Buffer.byteLength(currentPassword, "utf8") > 72)) {
    return res.status(400).json({ error: "Enter your current password." });
  }
  if (!isValidPassword(newPassword)) {
    return res.status(400).json({ error: PASSWORD_POLICY_MESSAGE });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || (!isForcedChange && !(await bcrypt.compare(currentPassword, user.passwordHash)))) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }
    if (isForcedChange && !user.mustChangePassword) {
      return res.status(401).json({ error: "This password change is no longer authorized. Sign in again." });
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

<<<<<<< HEAD
=======
<<<<<<< HEAD
async function issueRefreshSession(user, res) {
  const refreshToken = refreshTokenValue();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.refreshSession.create({
    data: { userId: user.id, tokenHash: tokenHash(refreshToken), expiresAt }
  });
  const secure = config.nodeEnv === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `smart_erp_refresh=${refreshToken}; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=2592000${secure}`);
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
async function createRefreshSessionRecord(user, store = prisma) {
  const refreshToken = refreshTokenValue();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await store.refreshSession.create({
    data: { userId: user.id, tokenHash: tokenHash(refreshToken), expiresAt }
  });
  return refreshToken;
}

function setRefreshCookie(res, refreshToken) {
  const secure = config.nodeEnv === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `smart_erp_refresh=${refreshToken}; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=2592000${secure}`);
}

function clearRefreshCookie(res) {
  const secure = config.nodeEnv === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `smart_erp_refresh=; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=0${secure}`);
}

async function issueRefreshSession(user, res) {
  const refreshToken = await createRefreshSessionRecord(user);
  setRefreshCookie(res, refreshToken);
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  if (![config.smtpHost, config.smtpUser, config.smtpPass, config.smtpFrom].every((value) => typeof value === "string" && value.trim())) {
    return res.status(503).json({
      error: "Password reset email is not configured. Configure SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM."
    });
  }
  let clientOrigin;
  try {
    const parsedOrigin = new URL(config.clientOrigin);
    if (!["http:", "https:"].includes(parsedOrigin.protocol) || parsedOrigin.username || parsedOrigin.password) {
      throw new Error("Invalid frontend origin.");
    }
    clientOrigin = parsedOrigin.origin;
  } catch {
    return res.status(503).json({
      error: "Password reset links are not configured. Set FRONTEND_URL to the ERP frontend origin."
    });
  }

<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && user.status === "active") {
      const resetToken = refreshTokenValue();
<<<<<<< HEAD
=======
<<<<<<< HEAD
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, OR: [{ usedAt: { not: null } }, { expiresAt: { lt: new Date() } }] } });
      await prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: tokenHash(resetToken), expiresAt: new Date(Date.now() + 30 * 60 * 1000) }
      });
      if (config.smtpHost && config.smtpUser && config.smtpPass && config.smtpFrom) {
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
      const resetTokenHash = tokenHash(resetToken);
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
      await prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
        await tx.passwordResetToken.create({
          data: { userId: user.id, tokenHash: resetTokenHash, expiresAt }
        });
      });

      try {
        const resetUrl = new URL("/reset-password", clientOrigin);
        resetUrl.searchParams.set("token", resetToken);
        const text = [
          "Smart ERP password reset",
          "",
          "We received a request to reset the password for your Smart ERP account.",
          `Use this single-use link within 30 minutes: ${resetUrl}`,
          "",
          "If you did not request this change, you can ignore this email. Your password will remain unchanged.",
          "Do not share this reset link with anyone."
        ].join("\n");
        const html = `
          <div style="background:#f8fafc;padding:32px 16px;font-family:Arial,sans-serif;color:#0f172a">
            <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
              <div style="padding:24px 28px;background:#0f2444;color:#fff">
                <span style="display:inline-block;width:36px;height:36px;line-height:36px;text-align:center;border-radius:10px;background:#168bd2;font-weight:700">S</span>
                <span style="margin-left:10px;font-size:20px;font-weight:700">Smart ERP</span>
              </div>
              <div style="padding:28px">
                <h1 style="margin:0 0 16px;font-size:22px">Reset your password</h1>
                <p style="line-height:1.6;color:#475569">We received a request to reset the password for your Smart ERP account. Use the button below to choose a new password.</p>
                <p style="margin:28px 0"><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#1677c8;color:#fff;text-decoration:none;font-weight:700">Reset password</a></p>
                <p style="line-height:1.6;color:#475569">This single-use link expires in 30 minutes. If you did not request a reset, ignore this email; your password will remain unchanged. Do not share this link with anyone.</p>
                <p style="margin-top:28px;font-size:12px;color:#64748b">If the button does not work, copy and paste this address into your browser:<br><a href="${resetUrl}" style="color:#1677c8;word-break:break-all">${resetUrl}</a></p>
              </div>
            </div>
          </div>
        `.trim();
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
        const transporter = nodemailer.createTransport({
          host: config.smtpHost,
          port: config.smtpPort,
          secure: config.smtpSecure,
          auth: { user: config.smtpUser, pass: config.smtpPass }
        });
<<<<<<< HEAD
=======
<<<<<<< HEAD
        const resetUrl = `${config.clientOrigin}/reset-password?token=${encodeURIComponent(resetToken)}`;
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
        await transporter.sendMail({
          from: config.smtpFrom,
          to: user.email,
          subject: "Smart ERP password reset",
<<<<<<< HEAD
=======
<<<<<<< HEAD
          text: `Reset your Smart ERP password using this link: ${resetUrl}\nThe link expires in 30 minutes.`,
          html: `<p>Reset your Smart ERP password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 30 minutes.</p>`
        });
      }
    }
    return res.json({ message: "If the account exists, password reset instructions have been prepared." });
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
          text,
          html
        });
      } catch {
        try {
          await prisma.passwordResetToken.deleteMany({ where: { tokenHash: resetTokenHash } });
        } catch {
          console.error("Could not remove an unsent password reset token.");
        }
        console.error("Password reset email delivery failed.");
      }
    }
    return res.json({ message: PASSWORD_RESET_MESSAGE });
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false, tokenVersion: { increment: 1 } }
      });
      await tx.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
      await tx.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
      await tx.refreshSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    });
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    const passwordHash = await hashPassword(newPassword);
    const now = new Date();
    const reset = await prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now }
      });
      if (consumed.count !== 1) return false;

      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          mustChangePassword: false,
          tokenVersion: { increment: 1 },
          failedLoginCount: 0,
          lockedUntil: null
        }
      });
      await tx.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
      await tx.refreshSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
      return true;
    });
    if (!reset) return res.status(400).json({ error: "The password reset token is invalid or expired." });
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
    return res.json({ message: "Password reset successfully. Sign in with your new password." });
  } catch (error) { return next(error); }
}

async function refresh(req, res, next) {
<<<<<<< HEAD
=======
<<<<<<< HEAD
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
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/(?:^|;\s*)smart_erp_refresh=([^;]+)/);
  const token = match ? match[1] : "";
  if (!token) {
    clearRefreshCookie(res);
    return res.status(401).json({ error: "A refresh session is required." });
  }

  try {
    const now = new Date();
    const refreshed = await prisma.$transaction(async (tx) => {
      const session = await tx.refreshSession.findUnique({ where: { tokenHash: tokenHash(token) } });
      if (!session || session.revokedAt || session.expiresAt <= now) return null;

      const consumed = await tx.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now }
      });
      if (consumed.count !== 1) return null;

      const user = await tx.user.findUnique({ where: { id: session.userId }, include: ROLE_INCLUDE });
      if (!user || user.status !== "active" || !user.role) return null;

      return {
        user,
        accessToken: issueToken(user),
        refreshToken: await createRefreshSessionRecord(user, tx)
      };
    });
    if (!refreshed) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: "The refresh session is invalid or expired." });
    }

    setRefreshCookie(res, refreshed.refreshToken);
    return res.json({ user: publicUser(refreshed.user), token: refreshed.accessToken });
<<<<<<< HEAD
=======
>>>>>>> a6ea6a1 (Update Smart ERP System)
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
  } catch (error) { return next(error); }
}

module.exports = { register, login, logout, getCurrentUser, changePassword, forgotPassword, resetPassword, refresh, getNotificationPreferences, updateNotificationPreferences, publicUser };
