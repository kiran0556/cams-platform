const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  login,
  changePassword,
  logout,
  getCurrentUser,
  activateAccount,
  issueActivationCode
} = require("../controllers/authController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

// Rate limiter for authentication attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25, // allow reasonable attempts during testing, blocks aggressive brute-force
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes."
  }
});

// Public authentication & activation routes
router.post("/login", authLimiter, login);
router.post("/activate", authLimiter, activateAccount);

// HOD-only activation code issuance
router.post("/activation-code", requireAuth, requirePasswordChanged, requireRole("HOD"), issueActivationCode);

// Protected routes (require valid JWT via cookie or Bearer header)
router.post("/change-password", requireAuth, changePassword);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, getCurrentUser);

// RBAC validation endpoints (used for Phase 1 testing and role verification)
router.get(
  "/hod-only",
  requireAuth,
  requirePasswordChanged,
  requireRole("HOD"),
  (req, res) => {
    res.json({
      success: true,
      message: "HOD authorization verified successfully.",
      user: req.user
    });
  }
);

router.get(
  "/faculty-only",
  requireAuth,
  requirePasswordChanged,
  requireRole("FACULTY"),
  (req, res) => {
    res.json({
      success: true,
      message: "Faculty authorization verified successfully.",
      user: req.user
    });
  }
);

router.get(
  "/student-only",
  requireAuth,
  requirePasswordChanged,
  requireRole("STUDENT"),
  (req, res) => {
    res.json({
      success: true,
      message: "Student authorization verified successfully.",
      user: req.user
    });
  }
);

module.exports = router;
