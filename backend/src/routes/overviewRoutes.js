const express = require("express");
const router = express.Router();
const { getOverviewStats, getAuditLogs } = require("../controllers/overviewController");
const { requireAuth, requireRole, requirePasswordChanged } = require("../middleware/authMiddleware");

// GET /api/overview/stats (Protected, HOD only)
router.get("/stats", requireAuth, requirePasswordChanged, requireRole("HOD"), getOverviewStats);
router.get("/audit-logs", requireAuth, requirePasswordChanged, requireRole("HOD"), getAuditLogs);

module.exports = router;
