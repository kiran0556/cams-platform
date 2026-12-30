const mongoose = require("mongoose");

const studentEnrollmentSchema = new mongoose.Schema(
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
    semesterNumber: {
      type: Number,
      required: true
    },
    rollNumberSnapshot: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    enrollmentStatus: {
      type: String,
      enum: ["ACTIVE", "COMPLETED", "PROMOTED", "DETAINED", "TRANSFERRED"],
      default: "ACTIVE"
    },
    effectiveDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

studentEnrollmentSchema.index(
  { studentId: 1, academicYearId: 1, semesterNumber: 1 },
  { unique: true }
);
studentEnrollmentSchema.index({ sectionId: 1, enrollmentStatus: 1 });
studentEnrollmentSchema.index({ studentId: 1, enrollmentStatus: 1 });

module.exports =
  mongoose.models.StudentEnrollment ||
  mongoose.model("StudentEnrollment", studentEnrollmentSchema);
