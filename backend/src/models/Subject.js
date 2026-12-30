const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    courseCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    courseTitle: {
      type: String,
      required: true,
      trim: true
    },
    department: {
      type: String,
      required: true,
      default: "CSE",
      trim: true
    },
    credits: {
      type: Number,
      required: true,
      default: 3.0
    },
    type: {
      type: String,
      enum: ["THEORY", "LAB", "CRT", "MANDATORY_NON_CREDIT"],
      default: "THEORY"
    },
    hoursRequired: {
      type: Number,
      default: 3
    },
    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

subjectSchema.index({ department: 1, status: 1 });

module.exports = mongoose.models.Subject || mongoose.model("Subject", subjectSchema);
