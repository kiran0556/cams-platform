const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { User } = require("../models");

dotenv.config();

const resetHod = async () => {
  try {
    await connectDB();
    const email = (process.env.HOD_EMAIL || "hodcse@svrec.ac.in").toLowerCase();
    const password = process.env.HOD_INITIAL_PASSWORD || "hod@123";
    const passwordHash = await bcrypt.hash(password, 12);

    await User.updateOne(
      { email },
      {
        $set: {
          name: process.env.HOD_NAME || "HOD CSE",
          passwordHash,
          role: "HOD",
          mustChangePassword: false,
          isActive: true
        }
      },
      { upsert: true }
    );

    console.log(`HOD password successfully synchronized to: ${password}`);
  } catch (err) {
    console.error("Error resetting HOD:", err.message);
  } finally {
    await mongoose.disconnect();
  }
};

resetHod();
