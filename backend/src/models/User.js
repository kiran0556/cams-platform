const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      required: true,
      enum: ["HOD", "FACULTY", "STUDENT"]
    },
    mustChangePassword: {
      type: Boolean,
      default: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    profileRef: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "profileModel",
      default: null
    },
    profileModel: {
      type: String,
      enum: ["Student", "Faculty", null],
      default: null
    },
    failedLoginAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: {
      type: Date,
      default: null
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    activationTokenHash: {
      type: String,
      default: null,
      select: false
    },
    activationExpiresAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

userSchema.index({ role: 1, isActive: 1 });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
