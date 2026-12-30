const mongoose = require("mongoose");

const examinationSchema = new mongoose.Schema(
  {
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      required: true
    },
    semesterNumber: {
      type: Number,
      required: true
    },
    examName: {
      type: String,
      required: true,
      trim: true
    },
    examCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    maxMarks: {
      type: Number,
      required: true,
      default: 30
    },
    startDate: {
      type: Date,
      default: null
    },
    endDate: {
      type: Date,
      default: null
    },
    isPublished: {
      type: Boolean,
      default: false
    },
    publishedAt: {
      type: Date,
      default: null
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

examinationSchema.index(
  { academicYearId: 1, semesterNumber: 1, examCode: 1 },
  { unique: true }
);

module.exports =
  mongoose.models.Examination ||
  mongoose.model("Examination", examinationSchema);
