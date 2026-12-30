const mongoose = require("mongoose");

const attendanceSessionSchema = new mongoose.Schema(
  {
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      required: true
    },
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: true
    },
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      required: true
    },
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FacultyAssignment",
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    dayOfWeek: {
      type: String,
      enum: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      required: true
    },
    periodNumber: {
      type: Number,
      required: true
    },
    totalEnrolled: {
      type: Number,
      required: true,
      min: 0
    },
    totalPresent: {
      type: Number,
      required: true,
      min: 0
    },
    totalAbsent: {
      type: Number,
      required: true,
      min: 0
    },
    isLocked: {
      type: Boolean,
      default: true
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ["SUBMITTED", "CORRECTION_PENDING", "CORRECTED"],
      default: "SUBMITTED"
    }
  },
  {
    timestamps: true
  }
);

// Unique compound index: prevents double attendance submission for the same section, date, and period!
attendanceSessionSchema.index(
  { sectionId: 1, date: 1, periodNumber: 1 },
  { unique: true }
);
attendanceSessionSchema.index({ facultyId: 1, date: 1 });
attendanceSessionSchema.index({ subjectId: 1, sectionId: 1 });

module.exports =
  mongoose.models.AttendanceSession ||
  mongoose.model("AttendanceSession", attendanceSessionSchema);
