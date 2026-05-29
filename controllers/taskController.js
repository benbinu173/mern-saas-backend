
const Task = require("../models/Task");
const Project = require("../models/Project");
 
/* CREATE TASK */
exports.createTask = async (req, res) => {
  try {
    const { title, description, projectId, assignedTo, dueDate } = req.body;
 
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }
 
    const task = await Task.create({
      title,
      description,
      project: projectId,
      assignedTo: assignedTo || null,
      dueDate,
      createdBy: req.user._id,
    });
 
    res.status(201).json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};
 
/* GET TASKS BY PROJECT */
exports.getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      project: req.params.projectId,
    }).populate("assignedTo", "name email");
 
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
 
/* UPDATE TASK STATUS */
exports.updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
 
    const task = await Task.findByIdAndUpdate(
      req.params.taskId,
      { status },
      { returnDocument: "after" }
    );
 
    const io = req.app.get("io");
    io.emit("taskUpdated", task);
 
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
 
/* GET ACTIVE TASK COUNT FOR A WORKSPACE */
// GET /api/tasks/workspace/:workspaceId/active-count
// Finds all projects in the workspace, then counts tasks
// where status is "todo" or "in-progress" across all of them.
// Returns: { activeTasks: Number, totalTasks: Number }
exports.getWorkspaceActiveTaskCount = async (req, res) => {
  try {
    const { workspaceId } = req.params;
 
    // Step 1: get all project IDs belonging to this workspace
    const projects = await Project.find({ workspace: workspaceId }).select("_id");
    const projectIds = projects.map((p) => p._id);
 
    if (projectIds.length === 0) {
      return res.json({ activeTasks: 0, totalTasks: 0 });
    }
 
    // Step 2: count active tasks (todo + in-progress) across all those projects
    const activeTasks = await Task.countDocuments({
      project: { $in: projectIds },
      status:  { $in: ["todo", "in-progress"] },
    });
 
    // Step 3: also return total so the frontend can show completion context
    const totalTasks = await Task.countDocuments({
      project: { $in: projectIds },
    });
 
    res.json({ activeTasks, totalTasks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};