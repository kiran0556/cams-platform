const mongoose = require("mongoose");

const periodConfigSchema = new mongoose.Schema(
  {
    periodNumber: { type: Number, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    isBreak: { type: Boolean, default: false }
  },
  { _id: false }
);

const timetableGridCellSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: String,
      enum: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      required: true
    },
    periodNumber: { type: Number, required: true },
    subjectCode: { type: String, required: true, trim: true },
    subjectName: { type: String, trim: true },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      default: null
    },
    facultyShortCode: { type: String, required: true, trim: true },
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    },
    room: { type: String, default: "316", trim: true },
    isLabSession: { type: Boolean, default: false },
    labBatch: { type: String, default: null }
  },
  { _id: false }
);

const timetableSchema = new mongoose.Schema(
  {
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: true
    },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      required: true
    },
    versionNumber: {
      type: Number,
      required: true,
      default: 1
    },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT"
    },
    effectiveFrom: {
      type: Date,
      required: true
    },
    instructionClosure: {
      type: Date,
      default: null
    },
    sourceDocument: {
      fileName: String,
      fileType: { type: String, enum: ["PDF", "WORD", "EXCEL"] },
      filePath: String,
      fileSize: Number,
      uploadedAt: { type: Date, default: Date.now },
      uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
    },
    periodsConfiguration: [periodConfigSchema],
    grid: [timetableGridCellSchema],
    publishedAt: { type: Date, default: null },
    publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  {
    timestamps: true
  }
);

timetableSchema.index({ sectionId: 1, versionNumber: 1 }, { unique: true });
timetableSchema.index({ sectionId: 1, status: 1 });

module.exports = mongoose.models.Timetable || mongoose.model("Timetable", timetableSchema);
