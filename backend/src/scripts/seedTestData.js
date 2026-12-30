const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { User, Faculty, Student } = require("../models");

dotenv.config();

const seedTestData = async () => {
  try {
    await connectDB();
    console.log("Seeding initial role accounts for Phase 1...");

    // 1. Seed / Ensure HOD Account
    const hodEmail = (process.env.HOD_EMAIL || "hodcse@svrec.ac.in").toLowerCase();
    let hodUser = await User.findOne({ email: hodEmail });

    if (!hodUser) {
      const hodPassword = process.env.HOD_INITIAL_PASSWORD || "hodcse@123";
      const hash = await bcrypt.hash(hodPassword, 12);
      hodUser = await User.create({
        name: process.env.HOD_NAME || "HOD CSE",
        email: hodEmail,
        passwordHash: hash,
        role: "HOD",
        mustChangePassword: true,
        isActive: true
      });
      console.log(`Created HOD: ${hodEmail} (initial password: ${hodPassword})`);
    } else {
      console.log(`HOD already exists: ${hodEmail}`);
    }

    // 2. Seed Sample Faculty Account: Mr. Kadiyala Raghavendra (KR)
    const facultyEmail = "raghavendra.k@svrec.ac.in";
    let facultyUser = await User.findOne({ email: facultyEmail });

    if (!facultyUser) {
      const facultyPassword = "faculty@123";
      const hash = await bcrypt.hash(facultyPassword, 12);
      facultyUser = await User.create({
        name: "Mr. Kadiyala Raghavendra",
        email: facultyEmail,
        passwordHash: hash,
        role: "FACULTY",
        mustChangePassword: true,
        isActive: true,
        profileModel: "Faculty"
      });

      const facultyProfile = await Faculty.create({
        userId: facultyUser._id,
        facultyCode: "KR",
        name: "Mr. Kadiyala Raghavendra",
        designation: "Assistant Professor",
        department: "CSE",
        collegeEmail: facultyEmail,
        phone: "9876543210",
        status: "ACTIVE"
      });

      facultyUser.profileRef = facultyProfile._id;
      await facultyUser.save();
      console.log(`Created Faculty: ${facultyEmail} / Code: KR (initial password: ${facultyPassword})`);
    } else {
      console.log(`Faculty already exists: ${facultyEmail}`);
    }

    // 3. Seed Sample Student Account: KOTLA ABDUL AZEES (24AM1A0501)
    const studentRollNumber = "24AM1A0501";
    const studentEmail = `${studentRollNumber.toLowerCase()}@svrec.ac.in`;
    let studentUser = await User.findOne({ email: studentEmail });

    if (!studentUser) {
      const studentPassword = studentRollNumber; // Default initial password is roll number
      const hash = await bcrypt.hash(studentPassword, 12);
      studentUser = await User.create({
        name: "KOTLA ABDUL AZEES",
        email: studentEmail,
        passwordHash: hash,
        role: "STUDENT",
        mustChangePassword: true,
        isActive: true,
        profileModel: "Student"
      });

      const studentProfile = await Student.create({
        userId: studentUser._id,
        rollNumber: studentRollNumber,
        name: "KOTLA ABDUL AZEES",
        gender: "M",
        collegeEmail: studentEmail,
        phone: "9123456780",
        admissionYear: 2024,
        department: "CSE",
        profileStatus: "ACTIVE"
      });

      studentUser.profileRef = studentProfile._id;
      await studentUser.save();
      console.log(`Created Student: ${studentRollNumber} / Email: ${studentEmail} (initial password: ${studentPassword})`);
    } else {
      console.log(`Student already exists: ${studentEmail}`);
    }

    console.log("Phase 1 seeding completed successfully.");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedTestData();
