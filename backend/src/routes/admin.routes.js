const express = require("express");
const { authorizePermissions } = require("../middleware/authorize");
const { requireAuth } = require("../middleware/auth");
const {
  createDepartment,
  createPermission,
  createRole,
  createUser,
  deleteDepartment,
  deletePermission,
  deleteRole,
  listAuditLogs,
  listDepartments,
  listPermissions,
  listRoleHistory,
  listRoles,
  listUserHistory,
  listUsers,
  resetUserPassword,
  updateDepartment,
  updatePermission,
  updateRole,
  updateUser,
  userSummary
} = require("../controllers/admin.controller");

const router = express.Router();

function authorizeAdmin(permission) {
  return (req, res, next) => {
    const role = req.user?.role?.slug;
    if (role === "administrator" || role === "admin") return next();
    return authorizePermissions(permission)(req, res, next);
  };
}

router.use(requireAuth);

router.get("/users/summary", authorizeAdmin("admin_users:read"), userSummary);
router.get("/users", authorizeAdmin("admin_users:read"), listUsers);
router.post("/users", authorizeAdmin("admin_users:create"), createUser);
router.get("/users/:id/history", authorizeAdmin("admin_users:read"), listUserHistory);
router.patch("/users/:id", authorizeAdmin("admin_users:update"), updateUser);
router.patch("/users/:id/password", authorizeAdmin("admin_users:update"), resetUserPassword);

router.get("/roles", authorizeAdmin("admin_roles:read"), listRoles);
router.get("/roles/:id/history", authorizeAdmin("admin_roles:read"), listRoleHistory);
router.post("/roles", authorizeAdmin("admin_roles:create"), createRole);
router.patch("/roles/:id", authorizeAdmin("admin_roles:update"), updateRole);
router.delete("/roles/:id", authorizeAdmin("admin_roles:delete"), deleteRole);

router.get("/permissions", authorizeAdmin("admin_permissions:read"), listPermissions);
router.post("/permissions", authorizeAdmin("admin_permissions:create"), createPermission);
router.patch("/permissions/:id", authorizeAdmin("admin_permissions:update"), updatePermission);
router.delete("/permissions/:id", authorizeAdmin("admin_permissions:delete"), deletePermission);

router.get("/departments", authorizeAdmin("admin_departments:read"), listDepartments);
router.post("/departments", authorizeAdmin("admin_departments:create"), createDepartment);
router.patch("/departments/:id", authorizeAdmin("admin_departments:update"), updateDepartment);
router.delete("/departments/:id", authorizeAdmin("admin_departments:delete"), deleteDepartment);

router.get("/audit-logs", authorizeAdmin("admin_audit_logs:read"), listAuditLogs);

module.exports = router;
