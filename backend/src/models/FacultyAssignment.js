const mongoose = require("mongoose");

const facultyAssignmentSchema = new mongoose.Schema(
  {
    timetableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Timetable",
      required: true
    },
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
    dayOfWeek: {
      type: String,
      enum: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      required: true
    },
    periodNumber: {
      type: Number,
      required: true
    },
    approvalStatus: {
      type: String,
      enum: ["PROPOSED", "APPROVED", "REJECTED"],
      default: "PROPOSED"
    },
    isManualOverride: {
      type: Boolean,
      default: false
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    history: [
      {
        action: String,
        previousFacultyId: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty" },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        timestamp: { type: Date, default: Date.now },
        reason: String
      }
    ]
  },
  {
    timestamps: true
  }
);

facultyAssignmentSchema.index(
  { timetableId: 1, sectionId: 1, dayOfWeek: 1, periodNumber: 1 },
  { unique: true }
);
facultyAssignmentSchema.index({ facultyId: 1, approvalStatus: 1 });
facultyAssignmentSchema.index({ sectionId: 1, approvalStatus: 1 });

module.exports =
  mongoose.models.FacultyAssignment ||
  mongoose.model("FacultyAssignment", facultyAssignmentSchema);
