const mongoose = require("mongoose");

const attendanceEntrySchema = new mongoose.Schema(
  {
    attendanceSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AttendanceSession",
      required: true
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },
    status: {
      type: String,
      enum: ["PRESENT", "ABSENT"],
      required: true
    },
    isCorrected: {
      type: Boolean,
      default: false
    },
    originalStatus: {
      type: String,
      enum: ["PRESENT", "ABSENT", null],
      default: null
    },
    correctedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    correctedAt: {
      type: Date,
      default: null
    },
    correctionReason: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

attendanceEntrySchema.index(
  { attendanceSessionId: 1, studentId: 1 },
  { unique: true }
);
attendanceEntrySchema.index({ studentId: 1, status: 1 });

module.exports =
  mongoose.models.AttendanceEntry ||
  mongoose.model("AttendanceEntry", attendanceEntrySchema);
