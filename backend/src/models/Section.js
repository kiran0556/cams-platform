const mongoose = require("mongoose");

const sectionSchema = new mongoose.Schema(
  {
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicYear",
      required: true
    },
    department: {
      type: String,
      required: true,
      default: "CSE",
      trim: true
    },
    yearNumber: {
      type: Number,
      required: true,
      enum: [1, 2, 3, 4]
    },
    semesterNumber: {
      type: Number,
      required: true,
      enum: [1, 2, 3, 4, 5, 6, 7, 8]
    },
    sectionName: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    sectionCode: {
      type: String,
      required: true,
      trim: true
    },
    classTeacherFacultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    },
    lectureHall: {
      type: String,
      default: "316",
      trim: true
    },
    status: {
      type: String,
      enum: ["ACTIVE", "ARCHIVED"],
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

sectionSchema.index(
  { academicYearId: 1, department: 1, semesterNumber: 1, sectionName: 1 },
  { unique: true }
);
sectionSchema.index({ department: 1, yearNumber: 1, semesterNumber: 1 });

module.exports = mongoose.models.Section || mongoose.model("Section", sectionSchema);
