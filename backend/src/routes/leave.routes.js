const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { authorize, authorizePermissions } = require("../middleware/authorize");
const {
  getLeaveTypes, getMyLeaveRequests, listLeaveRequests, getLeaveRequest,
  createLeaveRequest, updateLeaveRequest, cancelLeaveRequest,
  approveLeaveRequest, rejectLeaveRequest
} = require("../controllers/leave.controller");

const router = express.Router();
router.use(requireAuth);

router.get("/types", getLeaveTypes);
router.get("/my", authorize("administrator", "hr_manager", "employee"), authorizePermissions("leave_requests:read"), getMyLeaveRequests);
router.get("/", authorize("administrator", "hr_manager"), authorizePermissions("leave_requests:read"), listLeaveRequests);
router.post("/", authorize("administrator", "employee", "hr_manager"), authorizePermissions("leave_requests:create"), createLeaveRequest);
router.get("/:id", authorizePermissions("leave_requests:read"), getLeaveRequest);
router.put("/:id", authorize("administrator", "employee", "hr_manager"), authorizePermissions("leave_requests:update"), updateLeaveRequest);
router.patch("/:id/cancel", authorize("administrator", "employee", "hr_manager"), authorizePermissions("leave_requests:cancel"), cancelLeaveRequest);
router.patch("/:id/approve", authorize("administrator", "hr_manager"), authorizePermissions("leave_requests:approve"), approveLeaveRequest);
router.patch("/:id/reject", authorize("administrator", "hr_manager"), authorizePermissions("leave_requests:approve"), rejectLeaveRequest);

module.exports = router;
