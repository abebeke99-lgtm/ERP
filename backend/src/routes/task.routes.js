const express = require("express");
const { requireAuth } = require("../middleware/auth");
const {
  createTask,
  deleteTask,
  getTask,
  getTaskActivity,
  getTaskSummary,
  listAssignees,
  listTasks,
  updateTask,
  updateTaskStatus
} = require("../controllers/task.controller");

const router = express.Router();

router.use(requireAuth);
router.get("/summary", getTaskSummary);
router.get("/assignees", listAssignees);
router.get("/activity", getTaskActivity);
router.get("/", listTasks);
router.post("/", createTask);
router.get("/:id", getTask);
router.put("/:id", updateTask);
router.patch("/:id/status", updateTaskStatus);
router.delete("/:id", deleteTask);

module.exports = router;
