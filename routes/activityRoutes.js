const express = require("express");
const router  = express.Router();
 
const protect = require("../middleware/authMiddleware");
const { getActivity } = require("../controllers/activityController");
 
// GET /api/activity — returns recent activity feed for the logged-in user
router.get("/", protect, getActivity);
 
module.exports = router;
 