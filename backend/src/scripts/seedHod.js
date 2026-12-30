
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const connectDB = require("../config/db");
const User = require("../models/User");

dotenv.config();

const seedHod = async () => {
  try {
    // Check required environment variables
    const { HOD_NAME, HOD_EMAIL, HOD_INITIAL_PASSWORD } = process.env;

    if (!HOD_NAME || !HOD_EMAIL || !HOD_INITIAL_PASSWORD) {
      throw new Error("Missing HOD configuration in .env");
    }

    // Connect to MongoDB
    await connectDB();

    const email = HOD_EMAIL.trim().toLowerCase();

    // Check whether HOD already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.role !== "HOD") {
        throw new Error("This email already belongs to a non-HOD account.");
      }

      console.log("HOD account already exists. No changes made.");
      return;
    }

    // Hash the initial password
    const passwordHash = await bcrypt.hash(HOD_INITIAL_PASSWORD, 12);

    // Create HOD account
    await User.create({
      name: HOD_NAME,
      email,
      passwordHash,
      role: "HOD",
      mustChangePassword: true,
      isActive: true
    });

    console.log("Initial HOD account created successfully.");
    console.log("Email:", email);
    console.log("Password change required at first login.");

  } catch (error) {
    console.error("HOD seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedHod();
