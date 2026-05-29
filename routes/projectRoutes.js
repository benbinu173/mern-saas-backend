const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  createProject,
  getProjects,
  getProjectCount,
} = require("../controllers/projectController");


router.get("/count",          protect, getProjectCount);
router.post("/", protect, createProject);
router.get("/:workspaceId", protect, getProjects);

module.exports = router;