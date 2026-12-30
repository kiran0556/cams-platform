require("dotenv").config();
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const mongoose = require("mongoose");
const User = require("../models/User");
const Faculty = require("../models/Faculty");
const Section = require("../models/Section");
const AcademicYear = require("../models/AcademicYear");
const Timetable = require("../models/Timetable");
const FacultyAssignment = require("../models/FacultyAssignment");
const { parseTimetableDocument } = require("../services/timetableParserService");

const ADDITIONAL_FACULTY = [
  { facultyCode: "SMD", name: "Mr. S. Mohan Das", collegeEmail: "mohandas.s@svrec.ac.in", designation: "Assistant Professor" },
  { facultyCode: "KAN", name: "Mr. K. Amarendranath", collegeEmail: "amarendranath.k@svrec.ac.in", designation: "Assistant Professor" },
  { facultyCode: "KSB", name: "Mrs. K. Shamshad Bhanu", collegeEmail: "shamshad.k@svrec.ac.in", designation: "Assistant Professor" },
  { facultyCode: "MRB", name: "Mr. M. Rajesh Babu", collegeEmail: "rajeshbabu.m@svrec.ac.in", designation: "Assistant Professor" },
  { facultyCode: "GRJ", name: "Mrs. Guddeti Raga Jyothi", collegeEmail: "ragajyothi.g@svrec.ac.in", designation: "Assistant Professor" },
  { facultyCode: "SC", name: "Mrs. Singam Chennama", collegeEmail: "chennama.s@svrec.ac.in", designation: "Assistant Professor" }
];

async function seedAllSectionTimetables() {
  console.log("\n========================================================");
  console.log("   SEEDING ALL SECTION TIMETABLES (CSE A - E)           ");
  console.log("========================================================\n");

  await connectDB();

  try {
    const hod = await User.findOne({ email: "hodcse@svrec.ac.in", role: "HOD" });
    if (!hod) throw new Error("HOD account not found.");

    const academicYear = await AcademicYear.findOne({ $or: [{ yearLabel: "2026-27" }, { isActive: true }] });
    if (!academicYear) throw new Error("Active academic year 2026-27 not found.");

    // 1. Ensure all faculty exist
    const defaultPasswordHash = await bcrypt.hash("faculty@123", 12);
    for (const f of ADDITIONAL_FACULTY) {
      let user = await User.findOne({ email: f.collegeEmail });
      if (!user) {
        user = await User.create({
          name: f.name,
          email: f.collegeEmail,
          passwordHash: defaultPasswordHash,
          role: "FACULTY",
          accountStatus: "ACTIVE",
          mustChangePassword: true
        });
      }

      let faculty = await Faculty.findOne({ facultyCode: f.facultyCode });
      if (!faculty) {
        faculty = await Faculty.create({
          userId: user._id,
          facultyCode: f.facultyCode,
          name: f.name,
          designation: f.designation,
          department: "CSE",
          collegeEmail: f.collegeEmail,
          status: "ACTIVE"
        });
        user.profileRef = faculty._id;
        user.profileModel = "Faculty";
        await user.save();
        console.log(`✔ Registered additional faculty: ${f.facultyCode} (${f.name})`);
      }
    }

    // 2. Sections and their timetable PDF files
    const sectionTimetableFiles = [
      { secName: "A", fileName: "3-1 timetable- CSE A.pdf" },
      { secName: "B", fileName: "3-1 timetable CSE- B.pdf" },
      { secName: "C", fileName: "3-1 timetable CSE- C.pdf" },
      { secName: "D", fileName: "3-1 timetable CSE- D.pdf" },
      { secName: "E", fileName: "3-1 timetable CSE- E.pdf" }
    ];

    const refDir = "F:/SVREC/reference data";

    for (const item of sectionTimetableFiles) {
      const section = await Section.findOne({ sectionName: item.secName, semesterNumber: 5 });
      if (!section) {
        console.warn(`Section ${item.secName} not found, skipping.`);
        continue;
      }

      const filePath = path.join(refDir, item.fileName);
      if (!fs.existsSync(filePath)) {
        console.warn(`File ${filePath} not found, skipping.`);
        continue;
      }

      console.log(`\n--- Processing Timetable for Section ${item.secName} ---`);

      // Archive previous published timetables for this section
      await Timetable.updateMany(
        { sectionId: section._id, status: "PUBLISHED" },
        { status: "ARCHIVED" }
      );

      // Parse document
      const parsed = await parseTimetableDocument({
        filePath,
        originalFilename: item.fileName,
        fileSize: fs.statSync(filePath).size,
        sectionId: section._id,
        academicYearId: academicYear._id,
        userId: hod._id
      });

      const timetable = parsed.timetable;

      // Publish timetable
      timetable.status = "PUBLISHED";
      timetable.publishedAt = new Date();
      timetable.publishedBy = hod._id;
      await timetable.save();

      // Generate faculty assignments
      let assignmentsCount = 0;
      for (const cell of timetable.grid) {
        if (cell.facultyId && cell.subjectId) {
          await FacultyAssignment.findOneAndUpdate(
            {
              timetableId: timetable._id,
              sectionId: section._id,
              dayOfWeek: cell.dayOfWeek,
              periodNumber: cell.periodNumber
            },
            {
              timetableId: timetable._id,
              academicYearId: academicYear._id,
              sectionId: section._id,
              subjectId: cell.subjectId,
              facultyId: cell.facultyId,
              dayOfWeek: cell.dayOfWeek,
              periodNumber: cell.periodNumber,
              approvalStatus: "APPROVED",
              approvedBy: hod._id,
              approvedAt: new Date(),
              isManualOverride: false
            },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
          );
          assignmentsCount++;
        }
      }

      console.log(`✔ Section ${item.secName}: Version ${timetable.versionNumber} PUBLISHED (${timetable.grid.length} cells).`);
      console.log(`✔ Generated ${assignmentsCount} approved Faculty Assignments.`);
    }

    const totalTimetables = await Timetable.countDocuments({ status: "PUBLISHED" });
    const totalAssignments = await FacultyAssignment.countDocuments({ approvalStatus: "APPROVED" });

    console.log("\n========================================================");
    console.log(`✔ All section timetables published! Total active: ${totalTimetables}`);
    console.log(`✔ Total approved faculty assignments in DB: ${totalAssignments}`);
    console.log("========================================================\n");
  } catch (error) {
    console.error("Seeding error:", error);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedAllSectionTimetables();
}

module.exports = seedAllSectionTimetables;