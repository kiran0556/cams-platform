const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    actorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    actorRole: {
      type: String,
      required: true
    },
    action: {
      type: String,
      required: true,
      enum: [
        "USER_LOGIN",
        "USER_LOGOUT",
        "USER_PASSWORD_CHANGE",
        "USER_PASSWORD_RESET",
        "ACCOUNT_ACTIVATED",
        "ACADEMIC_YEAR_CREATED",
        "ACADEMIC_YEAR_UPDATED",
        "SECTION_CREATED",
        "SECTION_UPDATED",
        "SECTION_DELETED",
        "SUBJECT_CREATED",
        "STUDENT_CREATED",
        "STUDENT_UPDATED",
        "STUDENT_DELETED",
        "STUDENT_ENROLLED",
        "STUDENT_IMPORT_CONFIRMED",
        "FACULTY_CREATED",
        "FACULTY_UPDATED",
        "FACULTY_DELETED",
        "FACULTY_IMPORT_CONFIRMED",
        "TIMETABLE_UPLOADED",
        "TIMETABLE_DRAFT_UPDATED",
        "TIMETABLE_PUBLISHED",
        "ASSIGNMENT_APPROVED",
        "ASSIGNMENT_OVERRIDDEN",
        "ATTENDANCE_SUBMITTED",
        "ATTENDANCE_CORRECTED",
        "ATTENDANCE_CORRECTION_REQUESTED",
        "EXAM_CYCLE_CREATED",
        "MARKS_ENTERED",
        "MARKS_UPLOADED",
        "MARKS_PUBLISHED",
        "NOTIFICATION_SENT"
      ]
    },
    targetEntity: {
      type: String,
      required: true
    },
    targetEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    beforeState: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    afterState: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    reason: {
      type: String,
      default: null
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: false
  }
);

auditLogSchema.index({ actorUserId: 1, action: 1, timestamp: -1 });
auditLogSchema.index({ targetEntity: 1, targetEntityId: 1, timestamp: -1 });

module.exports = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
