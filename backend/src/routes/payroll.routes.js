const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const payroll = require("../controllers/payroll.controller");

const router = express.Router();
router.use(requireAuth);

router.get("/salaries", authorize("administrator", "hr_manager", "finance_accounting_officer"), payroll.listSalaries);
router.put("/salaries/:employeeId", authorize("administrator", "hr_manager"), payroll.setSalary);
router.get("/", authorize("administrator", "hr_manager", "finance_accounting_officer", "auditor"), payroll.listRuns);
router.post("/", authorize("administrator", "hr_manager"), payroll.createRun);
router.post("/approve", authorize("administrator", "finance_accounting_officer"), payroll.approveRun);

module.exports = router;
