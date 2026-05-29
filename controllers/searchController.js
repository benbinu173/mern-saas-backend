const Workspace = require("../models/Workspace");
const Project   = require("../models/Project");
const Task      = require("../models/Task");
 
/* GLOBAL SEARCH
 * GET /api/search?q=<query>
 * Searches workspaces, projects, and tasks the user has access to.
 * All three queries run in parallel via Promise.all for speed.
 * Returns: { workspaces: [], projects: [], tasks: [] }
 * Each item includes enough context to build a navigation link.
 */
exports.search = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
 
    // Return empty results for blank or very short queries
    if (q.length < 2) {
      return res.json({ workspaces: [], projects: [], tasks: [] });
    }
 
    const regex = new RegExp(q, "i"); // case-insensitive partial match
 
    // ── Step 1: find all workspaces the user belongs to ───────────
    const userWorkspaces = await Workspace.find({
      "members.user": req.user._id,
    }).select("_id name");
 
    const workspaceIds = userWorkspaces.map((w) => w._id);
 
    // ── Step 2: run all three searches in parallel ────────────────
    const [matchedWorkspaces, matchedProjects, matchedTasks] = await Promise.all([
      // Workspaces: match by name
      Workspace.find({
        _id:  { $in: workspaceIds },
        name: regex,
      })
        .select("name createdAt")
        .limit(5),
 
      // Projects: match by name or description, within user's workspaces
      Project.find({
        workspace: { $in: workspaceIds },
        $or: [{ name: regex }, { description: regex }],
      })
        .populate("workspace", "name _id")
        .select("name description workspace createdAt")
        .limit(8),
 
      // Tasks: match by title or description, within user's projects
      Task.find({
        $or: [{ title: regex }, { description: regex }],
      })
        .populate({
          path:     "project",
          select:   "name workspace",
          populate: { path: "workspace", select: "name _id" },
        })
        .select("title status project createdAt")
        .limit(10),
    ]);
 
    // ── Step 3: filter tasks to only those in the user's workspaces ─
    // (Task query can't directly filter by workspace — we filter post-query)
    const wsIdStrings = workspaceIds.map((id) => id.toString());
    const filteredTasks = matchedTasks.filter(
      (t) => t.project?.workspace && wsIdStrings.includes(t.project.workspace._id.toString())
    );
 
    res.json({
      workspaces: matchedWorkspaces,
      projects:   matchedProjects,
      tasks:      filteredTasks,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
 