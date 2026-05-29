const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
createTask,
getTasks,
updateTaskStatus,
getWorkspaceActiveTaskCount,
} = require("../controllers/taskController");

router.get("/workspace/:workspaceId/active-count", protect, getWorkspaceActiveTaskCount); 

router.post("/", protect, createTask);

router.get("/:projectId", protect, getTasks);

router.put("/:taskId/status", protect, updateTaskStatus);

module.exports = router;