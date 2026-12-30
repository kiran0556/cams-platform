const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    rollNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    gender: {
      type: String,
      enum: ["M", "F", "OTHER", "MALE", "FEMALE"],
      required: true
    },
    collegeEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true,
      default: null
    },
    parentPhone: {
      type: String,
      trim: true,
      default: null
    },
    dob: {
      type: Date,
      default: null
    },
    admissionYear: {
      type: Number,
      required: true,
      default: 2024
    },
    // Academic Year starting number (e.g. 2026 for 2026-27)
    academicYearNumber: {
      type: Number,
      default: 2026
    },
    academicYearLabel: {
      type: String,
      default: "2026-27",
      trim: true
    },
    // Batch Duration (Difference must be exactly 4 years)
    startYear: {
      type: Number,
      default: 2024
    },
    passingYear: {
      type: Number,
      default: 2028
    },
    // Current Academic Year Level: I, II, III, IV
    currentYear: {
      type: String,
      enum: ["I", "II", "III", "IV"],
      default: "III"
    },
    currentYearNumber: {
      type: Number,
      enum: [1, 2, 3, 4],
      default: 3
    },
    // Current Semester: 1 to 8
    semesterNumber: {
      type: Number,
      enum: [1, 2, 3, 4, 5, 6, 7, 8],
      default: 5
    },
    // Section: A, B, C, etc.
    sectionName: {
      type: String,
      uppercase: true,
      trim: true,
      default: "A"
    },
    department: {
      type: String,
      required: true,
      default: "CSE",
      trim: true
    },
    profileStatus: {
      type: String,
      enum: ["ACTIVE", "ALUMNI", "DETAINED", "TRANSFERRED"],
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

studentSchema.index({ department: 1, admissionYear: 1 });
studentSchema.index({ academicYearNumber: 1, currentYear: 1, semesterNumber: 1, sectionName: 1 });
studentSchema.index({ startYear: 1, passingYear: 1 });

module.exports = mongoose.models.Student || mongoose.model("Student", studentSchema);
