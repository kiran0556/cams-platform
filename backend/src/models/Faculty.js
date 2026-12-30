const mongoose = require("mongoose");

const facultySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },
    facultyCode: {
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
    designation: {
      type: String,
      default: "Assistant Professor",
      trim: true
    },
    department: {
      type: String,
      required: true,
      default: "CSE",
      trim: true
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
    status: {
      type: String,
      enum: ["ACTIVE", "ON_LEAVE", "RELIEVED"],
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

facultySchema.index({ department: 1, status: 1 });

module.exports = mongoose.models.Faculty || mongoose.model("Faculty", facultySchema);
