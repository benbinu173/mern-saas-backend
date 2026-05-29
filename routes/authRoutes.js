const express = require("express");
const router = express.Router();
 
const {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  updatePassword
} = require("../controllers/authController");
 
// ✅ Default import — no curly braces
const protect = require("../middleware/authMiddleware");
 
// Public routes
router.post("/register", registerUser);
router.post("/login",    loginUser);
 
// Protected routes
router.get("/me",       protect, getMe);
router.put("/profile",  protect, updateProfile);
router.put("/password", protect, updatePassword);
 
module.exports = router;