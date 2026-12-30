const mongoose = require("mongoose");

const midMarkSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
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
    examinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Examination",
      required: true
    },
    maxMarks: {
      type: Number,
      required: true
    },
    assignmentMarks: {
      type: Number,
      default: null,
      min: 0
    },
    descriptiveMarks: {
      type: Number,
      default: null,
      min: 0
    },
    obtainedMarks: {
      type: Number,
      required: true,
      min: 0
    },
    isAbsent: {
      type: Boolean,
      default: false
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    importJobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ImportJob",
      default: null
    },
    publicationStatus: {
      type: String,
      enum: ["DRAFT", "SUBMITTED", "PUBLISHED"],
      default: "DRAFT"
    },
    history: [
      {
        previousMarks: Number,
        modifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        timestamp: { type: Date, default: Date.now },
        reason: String
      }
    ]
  },
  {
    timestamps: true
  }
);

// Prevent duplicate mark entry per exam per subject per student
midMarkSchema.index(
  { studentId: 1, subjectId: 1, examinationId: 1 },
  { unique: true }
);
midMarkSchema.index({ sectionId: 1, examinationId: 1, publicationStatus: 1 });

module.exports = mongoose.models.MidMark || mongoose.model("MidMark", midMarkSchema);
