const Workspace = require("../models/Workspace");
const Project   = require("../models/Project");
const Task      = require("../models/Task");
 
/* GET RECENT ACTIVITY
 * GET /api/activity                          → all workspaces (Dashboard)
 * GET /api/activity?workspaceId=xxx          → scoped to one workspace (WorkspacePage)
 *
 * Aggregates real events from existing collections using createdAt / updatedAt.
 * Returns the 8 most recent events, each with: { type, message, time, dot }
 */
exports.getActivity = async (req, res) => {
  try {
    const userId     = req.user._id;
    const scopedWsId = req.query.workspaceId || null;
 
    // ── Step 1: get workspaces ───────────────────────────────────
    // If workspaceId param is present, scope to that one workspace only.
    // Otherwise return activity across all user workspaces (Dashboard).
    const wsQuery = scopedWsId
      ? { _id: scopedWsId, "members.user": userId }
      : { "members.user": userId };
 
    const workspaces = await Workspace.find(wsQuery)
      .populate("members.user", "name")
      .select("name createdAt members owner");
 
    const workspaceIds = workspaces.map((w) => w._id);
 
    // ── Step 2: get all projects in those workspaces ─────────────
    const projects = await Project.find({
      workspace: { $in: workspaceIds },
    })
      .populate("createdBy", "name")
      .populate("workspace", "name")
      .select("name createdAt createdBy workspace");
 
    const projectIds = projects.map((p) => p._id);
 
    // ── Step 3: get recent tasks in those projects ────────────────
    const tasks = await Task.find({
      project: { $in: projectIds },
    })
      .populate("createdBy", "name")
      .populate("project", "name")
      .select("title status createdAt updatedAt createdBy project")
      .sort({ updatedAt: -1 })
      .limit(30);
 
    // ── Step 4: build unified event list ─────────────────────────
    const events = [];
 
    // Workspace created events — only shown on Dashboard (not scoped view)
    if (!scopedWsId) {
      workspaces.forEach((ws) => {
        events.push({
          type:    "workspace_created",
          message: `Workspace "${ws.name}" was created`,
          time:    ws.createdAt,
          dot:     "#534AB7",
        });
      });
    }
 
    // Project created events
    projects.forEach((p) => {
      const by = p.createdBy?.name ? ` by ${p.createdBy.name}` : "";
      events.push({
        type:    "project_created",
        message: `Project "${p.name}" created${by}`,
        time:    p.createdAt,
        dot:     "#8A6F52",
      });
    });
 
    // Task created events
    tasks.forEach((t) => {
      const by = t.createdBy?.name ? ` by ${t.createdBy.name}` : "";
      events.push({
        type:    "task_created",
        message: `Task "${t.title}" added${by}`,
        time:    t.createdAt,
        dot:     "#6B7D4A",
      });
    });
 
    // Task completed events
    tasks
      .filter((t) => t.status === "done")
      .forEach((t) => {
        const created = new Date(t.createdAt).getTime();
        const updated = new Date(t.updatedAt).getTime();
        if (updated - created > 1000) {
          events.push({
            type:    "task_completed",
            message: `"${t.title}" was marked as done`,
            time:    t.updatedAt,
            dot:     "#6B7D4A",
          });
        }
      });
 
    // ── Step 5: sort and return top 8 ────────────────────────────
    events.sort((a, b) => new Date(b.time) - new Date(a.time));
    res.json(events.slice(0, 8));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};