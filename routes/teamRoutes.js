const express = require("express");
const router  = express.Router();
 
const protect = require("../middleware/authMiddleware");
 
const {
  getTeam,
  removeMember,
  updateMemberRole,
} = require("../controllers/teamController");
 
// GET  /api/team                                    → all members across user's workspaces
// DELETE /api/team/:workspaceId/members/:userId     → remove member from workspace
// PUT  /api/team/:workspaceId/members/:userId/role  → change member role
 
router.get("/",                                         protect, getTeam);
router.delete("/:workspaceId/members/:userId",          protect, removeMember);
router.put("/:workspaceId/members/:userId/role",        protect, updateMemberRole);
 
module.exports = router;
 