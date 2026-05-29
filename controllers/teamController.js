

const Workspace = require("../models/Workspace");
 
/* GET TEAM — all unique members across all user's workspaces
 * GET /api/team
 * Returns an array of member objects, each with:
 *   { user: { _id, name, email }, role, workspaces: [{ _id, name }] }
 * Members who appear in multiple workspaces are merged into one entry
 * with an array of the workspaces they share with the current user.
 */
exports.getTeam = async (req, res) => {
  try {
    // Find every workspace this user is a member of
    const workspaces = await Workspace.find({
      "members.user": req.user._id,
    }).populate("members.user", "name email");
 
    // Build a map: userId → { user, role, workspaces[] }
    // If a user appears in multiple workspaces, merge their workspace list
    const memberMap = new Map();
 
    workspaces.forEach((ws) => {
      ws.members.forEach((m) => {
        if (!m.user) return;
 
        const uid = m.user._id.toString();
 
        // Skip the current logged-in user — they'll see themselves in the sidebar
        if (uid === req.user._id.toString()) return;
 
        if (memberMap.has(uid)) {
          // Already seen — just add this workspace to their list
          memberMap.get(uid).workspaces.push({ _id: ws._id, name: ws.name });
        } else {
          memberMap.set(uid, {
            user:       m.user,
            role:       m.role,
            workspaces: [{ _id: ws._id, name: ws.name }],
          });
        }
      });
    });
 
    const members = Array.from(memberMap.values());
 
    // Also return workspace list so the frontend can populate invite dropdowns
    const workspaceList = workspaces.map((w) => ({ _id: w._id, name: w.name }));
 
    res.json({ members, workspaces: workspaceList });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
 
/* REMOVE MEMBER FROM WORKSPACE
 * DELETE /api/team/:workspaceId/members/:userId
 * Removes a user from a specific workspace's members array.
 * Only the workspace owner or an admin can do this.
 */
exports.removeMember = async (req, res) => {
  try {
    const { workspaceId, userId } = req.params;
 
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }
 
    // Only admins can remove members
    const requester = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (!requester || requester.role !== "admin") {
      return res.status(403).json({ message: "Only admins can remove members" });
    }
 
    // Cannot remove yourself
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot remove yourself" });
    }
 
    workspace.members = workspace.members.filter(
      (m) => m.user.toString() !== userId
    );
 
    await workspace.save();
    res.json({ message: "Member removed successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
 
/* UPDATE MEMBER ROLE
 * PUT /api/team/:workspaceId/members/:userId/role
 * Changes a member's role between "admin" and "member".
 * Only existing admins can promote/demote.
 */
exports.updateMemberRole = async (req, res) => {
  try {
    const { workspaceId, userId } = req.params;
    const { role } = req.body;
 
    if (!["admin", "member"].includes(role)) {
      return res.status(400).json({ message: "Role must be admin or member" });
    }
 
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace not found" });
    }
 
    // Only admins can change roles
    const requester = workspace.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (!requester || requester.role !== "admin") {
      return res.status(403).json({ message: "Only admins can change roles" });
    }
 
    const target = workspace.members.find(
      (m) => m.user.toString() === userId
    );
    if (!target) {
      return res.status(404).json({ message: "Member not found in workspace" });
    }
 
    target.role = role;
    await workspace.save();
 
    res.json({ message: `Role updated to ${role}` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};