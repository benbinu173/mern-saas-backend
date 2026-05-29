const express = require("express");
const router  = express.Router();
 
const protect = require("../middleware/authMiddleware");
 
const {
  createWorkspace,
  getWorkspaces,
  inviteMember,
  getWorkspaceMembers,
  renameWorkspace,
  deleteWorkspace,
} = require("../controllers/workspaceController");
 
router.post("/",                         protect, createWorkspace);
router.get("/",                          protect, getWorkspaces);
router.post("/:workspaceId/invite",      protect, inviteMember);
router.get("/:workspaceId/members",      protect, getWorkspaceMembers);
router.put("/:workspaceId/rename",       protect, renameWorkspace);   
router.delete("/:workspaceId",           protect, deleteWorkspace);    
 
module.exports = router;