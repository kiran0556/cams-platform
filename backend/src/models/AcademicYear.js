const mongoose = require("mongoose");

const academicYearSchema = new mongoose.Schema(
  {
    yearLabel: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    isActive: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

academicYearSchema.index({ isActive: 1 });

module.exports = mongoose.models.AcademicYear || mongoose.model("AcademicYear", academicYearSchema);
