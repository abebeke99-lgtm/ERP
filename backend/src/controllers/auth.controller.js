const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { config } = require("../config/env");
const { prisma } = require("../config/database");
const { hashPassword, isValidPassword } = require("../services/passwordPolicy");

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
  return role?.permissions?.map((entry) => entry.permission).filter(Boolean) || [];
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

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body.password;
  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";

  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({ error: "Username must be 3–32 characters using letters, numbers, underscores, or hyphens." });
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  if ((body.firstName !== undefined && typeof body.firstName !== "string")
    || (body.lastName !== undefined && typeof body.lastName !== "string")
    || firstName.length > 80
    || lastName.length > 80) {
    return res.status(400).json({ error: "First and last names must be text with at most 80 characters each." });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({
      error: "Password must be at least 12 characters with upper- and lowercase letters, a number, and a symbol (maximum 72 UTF-8 bytes)."
    });
  }

  try {
    const employeeRole = await prisma.role.findUnique({ where: { slug: "employee" } });
    if (!employeeRole) {
      return res.status(503).json({ error: "Registration is unavailable until system roles have been seeded." });
    }

    const user = await prisma.user.create({
      data: {
        username,
        firstName,
        lastName,
        email,
        passwordHash: await hashPassword(password),
        roleId: employeeRole.id,
        status: "active"
      },
      include: ROLE_INCLUDE
    });

    return res.status(201).json({ user: publicUser(user), token: issueToken(user) });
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
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { username: identifier }] },
      include: ROLE_INCLUDE
    });
    if (!user || user.status !== "active" || !user.role
      || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Username/email or password is incorrect." });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });
    return res.json({
      user: publicUser(user),
      token: issueToken({ ...updatedUser, role: user.role })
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
    return res.status(400).json({
      error: "New password must be at least 12 characters with upper- and lowercase letters, a number, and a symbol (maximum 72 UTF-8 bytes)."
    });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      return res.status(400).json({ error: "Choose a new password different from your current password." });
    }

    const result = await prisma.user.updateMany({
      where: { id: user.id, tokenVersion: req.authTokenVersion },
      data: {
        passwordHash: await hashPassword(newPassword),
        mustChangePassword: false,
        tokenVersion: { increment: 1 }
      }
    });
    if (result.count !== 1) {
      return res.status(401).json({ error: "Your session has expired. Sign in again." });
    }
    return res.json({ message: "Password changed. Sign in again with your new password." });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, logout, getCurrentUser, changePassword, publicUser };
