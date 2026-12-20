const express = require("express");
const { authorize } = require("../middleware/authorize");
const { requireAuth } = require("../middleware/auth");
const {
  createDepartment,
  createPermission,
  createRole,
  createUser,
  deleteDepartment,
  deletePermission,
  deleteRole,
  listDepartments,
  listPermissions,
  listRoles,
  listUsers,
  resetUserPassword,
  updateDepartment,
  updatePermission,
  updateRole,
  updateUser,
  userSummary
} = require("../controllers/admin.controller");

const router = express.Router();

router.use(requireAuth, authorize("administrator"));

router.get("/users/summary", userSummary);
router.get("/users", listUsers);
router.post("/users", createUser);
router.patch("/users/:id", updateUser);
router.patch("/users/:id/password", resetUserPassword);

router.get("/roles", listRoles);
router.post("/roles", createRole);
router.patch("/roles/:id", updateRole);
router.delete("/roles/:id", deleteRole);

router.get("/permissions", listPermissions);
router.post("/permissions", createPermission);
router.patch("/permissions/:id", updatePermission);
router.delete("/permissions/:id", deletePermission);

router.get("/departments", listDepartments);
router.post("/departments", createDepartment);
router.patch("/departments/:id", updateDepartment);
router.delete("/departments/:id", deleteDepartment);

module.exports = router;
