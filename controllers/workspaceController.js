const Workspace = require("../models/Workspace");
const User = require("../models/User");
const Project   = require("../models/Project");  
const Task      = require("../models/Task"); 

/* CREATE WORKSPACE */

exports.createWorkspace = async (req, res) => {

try {

const workspace = await Workspace.create({

  name: req.body.name,

  owner: req.user._id,

  members: [
    {
      user: req.user._id,
      role: "admin"
    }
  ]

});

res.status(201).json(workspace);

} catch (error) {

res.status(500).json({ message: error.message });

}

};

/* GET USER WORKSPACES */

exports.getWorkspaces = async (req, res) => {

  try {

    const workspaces = await Workspace.find({
      "members.user": req.user._id
    }).populate("members.user", "name email");

    res.json(workspaces);

  } catch (error) {

    res.status(500).json({ message: error.message });

  }

};



/* INVITE MEMBER */

exports.inviteMember = async (req, res) => {

try {

const { email } = req.body;
const { workspaceId } = req.params;

const user = await User.findOne({ email });

if (!user) {
  return res.status(404).json({ message: "User not found" });
}

const workspace = await Workspace.findById(workspaceId);

const alreadyMember = workspace.members.find(
  m => (m.user ? m.user.toString() : m.toString()) === user._id.toString()
);

if (alreadyMember) {
  return res.status(400).json({ message: "User already in workspace" });
}

workspace.members.push({
  user: user._id,
  role: "member"
});

await workspace.save();

res.json({ message: "User added to workspace" });

} catch (error) {

res.status(500).json({ message: error.message });

}

};

exports.getWorkspaceMembers = async (req, res) => {

  try {

    const workspace = await Workspace.findById(req.params.workspaceId)
      .populate("members.user", "name email");

    res.json(workspace.members);

  } catch (error) {

    res.status(500).json({ message: error.message });

  }

};

/* RENAME WORKSPACE
 * PUT /api/workspaces/:workspaceId/rename
 * Only admins or the owner can rename.
 */
exports.renameWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { name }        = req.body;
 
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Name is required" });
    }
 
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return res.status(404).json({ message: "Workspace not found" });
 
    // Only owner or admin members can rename
    const isOwner = workspace.owner.toString() === req.user._id.toString();
    const member  = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );
    const isAdmin = member?.role === "admin";
 
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Only admins can rename this workspace" });
    }
 
    workspace.name = name.trim();
    await workspace.save();
    res.json(workspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
 
/* DELETE WORKSPACE
 * DELETE /api/workspaces/:workspaceId
 * Only the workspace owner can delete.
 * Cascades: deletes all projects and their tasks inside the workspace.
 */
exports.deleteWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.params;
 
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return res.status(404).json({ message: "Workspace not found" });
 
    // Only the owner can delete — admins can rename but not delete
    if (workspace.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the workspace owner can delete it" });
    }
 
    // Step 1: find all projects in this workspace
    const projects   = await Project.find({ workspace: workspaceId }).select("_id");
    const projectIds = projects.map((p) => p._id);
 
    // Step 2: delete all tasks belonging to those projects
    if (projectIds.length > 0) {
      await Task.deleteMany({ project: { $in: projectIds } });
    }
 
    // Step 3: delete all projects
    await Project.deleteMany({ workspace: workspaceId });
 
    // Step 4: delete the workspace itself
    await Workspace.findByIdAndDelete(workspaceId);
 
    res.json({ message: "Workspace deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};