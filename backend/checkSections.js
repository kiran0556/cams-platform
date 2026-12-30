require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./src/config/db");
const { ImportJob, Section, StudentEnrollment } = require("./src/models");

async function check() {
  await connectDB();
  const jobs = await ImportJob.find().populate("sectionId");
  console.log("=== IMPORT JOBS IN DB ===");
  jobs.forEach((j) => {
    console.log({
      id: j._id,
      file: j.fileName,
      targetSection: j.sectionId ? j.sectionId.sectionName : "NONE",
      status: j.status,
      totalRows: j.totalRows,
      validRows: j.validRows
    });
  });

  const sections = await Section.find();
  console.log("\n=== ENROLLMENTS PER SECTION ===");
  for (let s of sections) {
    const count = await StudentEnrollment.countDocuments({ sectionId: s._id });
    console.log(`Section ${s.sectionName} (${s._id}): ${count} enrolled`);
  }
  await mongoose.disconnect();
}

check();
