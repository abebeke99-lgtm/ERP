const jwt = require("jsonwebtoken");
const { config } = require("../config/env");
const { prisma } = require("../config/database");

function unauthorized(res) {
  return res.status(401).json({ error: "The access token is invalid or expired." });
}

async function requireAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) {
    return res.status(401).json({ error: "Authentication is required." });
  }

  let claims;
  try {
    claims = jwt.verify(match[1], config.jwtSecret, {
      algorithms: ["HS256"],
      issuer: config.jwtIssuer,
      audience: config.jwtAudience
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return unauthorized(res);
    }
    return next(error);
  }

  if (typeof claims === "string"
    || typeof claims.sub !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(claims.sub)
    || !Number.isSafeInteger(claims.tokenVersion)) {
    return unauthorized(res);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        mustChangePassword: true,
        tokenVersion: true,
        roleId: true,
        departmentId: true,
        role: {
          select: {
            name: true,
            slug: true,
            permissions: {
              select: {
                permission: { select: { resource: true, action: true } }
              }
            }
          }
        }
      }
    });

    if (!user || user.status !== "active" || !user.role
      || user.tokenVersion !== claims.tokenVersion) {
      return unauthorized(res);
    }

    req.user = {
      ...user,
      _id: user.id,
      department: user.departmentId,
      role: {
        ...user.role,
        permissions: user.role.permissions.map((entry) => entry.permission)
      }
    };
    req.authTokenVersion = claims.tokenVersion;
    if (user.mustChangePassword) {
      const allowedDuringSetup = (req.method === "GET" && req.originalUrl.startsWith("/api/auth/me"))
        || (req.method === "POST" && req.originalUrl.startsWith("/api/auth/logout"))
        || (req.method === "PATCH" && req.originalUrl.startsWith("/api/auth/password"));
      if (!allowedDuringSetup) {
        return res.status(403).json({
          error: "Change your initial password before using the application.",
          code: "PASSWORD_CHANGE_REQUIRED"
        });
      }
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { requireAuth };
