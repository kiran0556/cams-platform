const { Notification, User, Student, StudentEnrollment, Faculty } = require("../models");
const { logAuditEvent } = require("../services/auditService");

/**
 * GET /api/notifications
 * Fetch authenticated user's notifications and unread count
 */
const getMyNotifications = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));
    const notifications = await Notification.find({ recipientUserId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipientUserId: req.user.id,
      isRead: false
    });

    return res.status(200).json({
      success: true,
      unreadCount,
      data: notifications
    });
  } catch (error) {
    console.error("Get notifications error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications."
    });
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification as read (only if owned by req.user)
 */
const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientUserId: req.user.id },
      { $set: { isRead: true, readAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: notification
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update notification."
    });
  }
};

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications for the current user as read
 */
const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipientUserId: req.user.id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read."
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to mark notifications as read."
    });
  }
};

/**
 * POST /api/notifications/broadcast
 * HOD or Faculty sends an announcement/notification to target audience
 * targetAudience: "ALL_STUDENTS" | "SECTION_STUDENTS" | "ALL_FACULTY" | "ALL"
 */
const broadcastNotification = async (req, res) => {
  try {
    const {
      title,
      message,
      category = "ACADEMIC",
      targetAudience = "ALL_STUDENTS",
      sectionId = null,
      actionUrl = null
    } = req.body;

    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: "Title and message are required."
      });
    }

    let recipients = [];

    if (targetAudience === "SECTION_STUDENTS" && sectionId) {
      const enrollments = await StudentEnrollment.find({
        sectionId,
        enrollmentStatus: "ACTIVE"
      }).populate("studentId", "userId");
      recipients = enrollments
        .filter((e) => e.studentId?.userId)
        .map((e) => ({ userId: e.studentId.userId, role: "STUDENT" }));
    } else if (targetAudience === "ALL_STUDENTS") {
      const users = await User.find({ role: "STUDENT", isActive: true }).select("_id role");
      recipients = users.map((u) => ({ userId: u._id, role: "STUDENT" }));
    } else if (targetAudience === "ALL_FACULTY") {
      const users = await User.find({ role: "FACULTY", isActive: true }).select("_id role");
      recipients = users.map((u) => ({ userId: u._id, role: "FACULTY" }));
    } else if (targetAudience === "ALL") {
      const users = await User.find({ isActive: true }).select("_id role");
      recipients = users.map((u) => ({ userId: u._id, role: u.role }));
    }

    // Deduplicate by userId
    const seen = new Set();
    const docs = [];
    for (const r of recipients) {
      const uid = r.userId.toString();
      if (!seen.has(uid)) {
        seen.add(uid);
        docs.push({
          recipientUserId: r.userId,
          recipientRole: r.role,
          title: title.trim(),
          message: message.trim(),
          category,
          actionUrl
        });
      }
    }

    if (docs.length > 0) {
      await Notification.insertMany(docs);
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "NOTIFICATION_SENT",
      targetEntity: "notifications",
      reason: `Broadcast '${title.trim()}' to ${docs.length} recipient(s) (${targetAudience})`
    });

    return res.status(201).json({
      success: true,
      message: `Announcement sent to ${docs.length} recipient(s).`,
      sentCount: docs.length
    });
  } catch (error) {
    console.error("Broadcast notification error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to send announcement."
    });
  }
};

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  broadcastNotification
};
