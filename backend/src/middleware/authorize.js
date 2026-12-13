function roleIdentifiers(user) {
  if (!user || !user.role) return [];
  if (typeof user.role === "string") return [user.role];
  return [user.role.slug, user.role.name].filter(Boolean);
}

function authorize(...allowedRoles) {
  if (allowedRoles.length === 0) {
    throw new TypeError("authorize requires at least one allowed role.");
  }

  return (req, res, next) => {
    const userRoles = roleIdentifiers(req.user);
    if (!allowedRoles.some((role) => userRoles.includes(role))) {
      return res.status(403).json({ error: "You do not have permission to access this resource." });
    }
    return next();
  };
}

function authorizePermissions(...requiredPermissions) {
  if (requiredPermissions.length === 0) {
    throw new TypeError("authorizePermissions requires at least one permission.");
  }

  return (req, res, next) => {
    const permissions = req.user?.role?.permissions || [];
    const granted = new Set(permissions.map(({ resource, action }) => `${resource}:${action}`));
    if (!requiredPermissions.every((permission) => granted.has(permission))) {
      return res.status(403).json({ error: "You do not have permission to access this resource." });
    }
    return next();
  };
}

module.exports = { authorize, authorizePermissions };
