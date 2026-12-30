const express = require("express");
const router = express.Router();
const {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  broadcastNotification
} = require("../controllers/notificationController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

router.use(requireAuth, requirePasswordChanged);

router.get("/", getMyNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:id/read", markNotificationRead);
router.post("/broadcast", requireRole("HOD", "FACULTY"), broadcastNotification);

module.exports = router;
