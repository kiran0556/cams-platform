const mongoose = require("mongoose");

const importJobSchema = new mongoose.Schema(
  {
    importType: {
      type: String,
      enum: ["STUDENTS", "FACULTY", "MID_MARKS", "TIMETABLE"],
      required: true
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    fileName: {
      type: String,
      required: true
    },
    filePath: {
      type: String,
      default: null
    },
    fileSize: {
      type: Number,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      default: null
    },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      default: null
    },
    examinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Examination",
      default: null
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      default: null
    },
    totalRows: {
      type: Number,
      default: 0
    },
    validRows: {
      type: Number,
      default: 0
    },
    invalidRows: {
      type: Number,
      default: 0
    },
    warningsCount: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ["PREVIEW_GENERATED", "CONFIRMED", "REJECTED", "FAILED"],
      default: "PREVIEW_GENERATED"
    },
    previewData: [mongoose.Schema.Types.Mixed],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    validationErrors: [
      {
        rowNumber: Number,
        rollNumber: String,
        field: String,
        message: String,
        rawValue: mongoose.Schema.Types.Mixed
      }
    ],
    confirmedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

importJobSchema.index({ uploadedBy: 1, importType: 1, status: 1 });

module.exports =
  mongoose.models.ImportJob || mongoose.model("ImportJob", importJobSchema);
