const express = require("express");
const router  = express.Router();
 
const protect        = require("../middleware/authMiddleware");
const { search }     = require("../controllers/searchController");
 
// GET /api/search?q=<query>
router.get("/", protect, search);
 
module.exports = router;
 