const Project = require("../models/Project");
const Workspace = require("../models/Workspace");

/* CREATE PROJECT */

exports.createProject = async (req, res) => {

  try {

    const { name, description, workspaceId } = req.body;

    const project = await Project.create({
      name,
      description,
      workspace: workspaceId,
      createdBy: req.user._id
    });

    res.status(201).json(project);

  } catch (error) {

    res.status(500).json({ message: error.message });

  }

};


/* GET PROJECTS BY WORKSPACE */

exports.getProjects = async (req, res) => {

  try {

    const projects = await Project.find({
      workspace: req.params.workspaceId
    });

    res.json(projects);

  } catch (error) {

    res.status(500).json({ message: error.message });

  }

};

/* GET TOTAL PROJECT COUNT ACROSS ALL USER WORKSPACES */
// GET /api/projects/count
// Finds every workspace the user belongs to, then counts all projects in those workspaces.
// Returns: { totalProjects: Number }
exports.getProjectCount = async (req, res) => {
  try {
    // Step 1: find all workspaces this user is a member of
    const workspaces = await Workspace.find({
      "members.user": req.user._id,
    }).select("_id");
 
    const workspaceIds = workspaces.map((w) => w._id);
 
    // Step 2: count all projects belonging to those workspaces
    const totalProjects = await Project.countDocuments({
      workspace: { $in: workspaceIds },
    });
 
    res.json({ totalProjects });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};