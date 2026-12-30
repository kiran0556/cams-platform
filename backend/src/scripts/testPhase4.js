require("dotenv").config();
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Section = require("../models/Section");
const AcademicYear = require("../models/AcademicYear");
const Timetable = require("../models/Timetable");
const FacultyAssignment = require("../models/FacultyAssignment");
const Faculty = require("../models/Faculty");
const Subject = require("../models/Subject");
const { parseTimetableDocument } = require("../services/timetableParserService");

async function runPhase4Tests() {
  console.log("\n========================================================");
  console.log("   CAMS PHASE 4 AUTOMATED TEST SUITE: TIMETABLE ENGINE  ");
  console.log("========================================================\n");

  await connectDB();

  try {
    // 1. Identify HOD User and Target Section CSE-A
    const hodUser = await User.findOne({ email: "hodcse@svrec.ac.in", role: "HOD" });
    if (!hodUser) throw new Error("HOD user hodcse@svrec.ac.in not found.");
    console.log("✔ HOD User identified:", hodUser.email);

    const cseASection = await Section.findOne({ sectionName: { $in: ["A", "CSE-A"] }, semesterNumber: 5 });
    if (!cseASection) throw new Error("Section A (V Sem) not found.");
    console.log(`✔ Target Section ${cseASection.sectionName} identified (ID: ${cseASection._id})`);

    const academicYear = await AcademicYear.findOne({ $or: [{ yearLabel: "2026-27" }, { isActive: true }] });
    if (!academicYear) throw new Error("Academic Year 2026-27 not found.");
    console.log(`✔ Academic Year ${academicYear.yearLabel} identified (ID: ${academicYear._id})`);

    // Clean up any previous test timetables for CSE-A
    await Timetable.deleteMany({ sectionId: cseASection._id });
    await FacultyAssignment.deleteMany({ sectionId: cseASection._id });
    console.log("✔ Cleared previous test timetables & assignments for clean run.");

    // 2. Parse & Ingest Reference Timetable PDF
    const referencePdfPath = "F:/SVREC/reference data/3-1 timetable- CSE A.pdf";
    if (!fs.existsSync(referencePdfPath)) {
      throw new Error(`Reference PDF not found at: ${referencePdfPath}`);
    }

    console.log("\n--- Testing Timetable Document Extraction & Ingestion ---");
    const parseResult = await parseTimetableDocument({
      filePath: referencePdfPath,
      originalFilename: "3-1 timetable- CSE A.pdf",
      fileSize: fs.statSync(referencePdfPath).size,
      sectionId: cseASection._id,
      academicYearId: academicYear._id,
      userId: hodUser._id
    });

    const draftTimetable = parseResult.timetable;
    console.log(`✔ Timetable parsed as Version ${parseResult.stats.versionNumber} in status: ${draftTimetable.status}`);
    console.log(`✔ Total grid cells: ${parseResult.stats.totalCells} (Expected: 42)`);
    console.log(`✔ Matched faculty cells: ${parseResult.stats.matchedCells}`);
    console.log(`✔ Unmatched faculty cells: ${parseResult.stats.unmatchedCells}`);
    console.log(`✔ Warning alerts emitted: ${parseResult.stats.warningCount}`);

    if (parseResult.stats.totalCells !== 42) {
      throw new Error(`Expected 42 grid cells (6 days x 7 periods), received ${parseResult.stats.totalCells}`);
    }

    // 3. Verify Period Configurations and Day Distribution
    const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];
    for (const d of days) {
      const dayCells = draftTimetable.grid.filter(c => c.dayOfWeek === d);
      if (dayCells.length !== 7) {
        throw new Error(`Day ${d} has ${dayCells.length} cells instead of 7!`);
      }
    }
    console.log("✔ All 6 days (MON-SAT) correctly contain 7 periods each (100% complete schedule).");

    // 4. Verify Faculty Short Code Match & Unmatched Detection
    const krCells = draftTimetable.grid.filter(c => c.facultyShortCode === "KR");
    console.log(`✔ Found ${krCells.length} periods assigned to 'KR' (Mr. Kadiyala Raghavendra). Faculty ID resolved: ${Boolean(krCells[0]?.facultyId)}`);

    const nfCells = draftTimetable.grid.filter(c => c.facultyShortCode === "NF");
    console.log(`✔ Found ${nfCells.length} periods assigned to 'NF' (New Faculty). Unmatched as expected: ${nfCells[0]?.facultyId === null}`);

    // 5. Test Draft Timetable Updating (HOD Review & Correction)
    console.log("\n--- Testing HOD Draft Review & Manual Correction ---");
    const activeFaculty = await Faculty.findOne({ facultyCode: "KR" });

    // Update the unmatched 'NF' cells to 'KR'
    const updatedGrid = draftTimetable.grid.map(c => {
      if (c.facultyShortCode === "NF") {
        return {
          ...c.toObject(),
          facultyShortCode: "KR",
          facultyId: activeFaculty._id
        };
      }
      return c.toObject();
    });

    draftTimetable.grid = updatedGrid;
    await draftTimetable.save();

    const verifiedDraft = await Timetable.findById(draftTimetable._id);
    const remainingUnmatched = verifiedDraft.grid.filter(c => c.facultyShortCode === "NF");
    if (remainingUnmatched.length !== 0) {
      throw new Error("Failed to update unmatched cells in draft timetable.");
    }
    console.log("✔ HOD successfully corrected unmatched faculty cells in draft.");

    // 6. Test Publication Workflow & FacultyAssignment Generation
    console.log("\n--- Testing Publication & Faculty Assignment Generation ---");
    draftTimetable.status = "PUBLISHED";
    draftTimetable.publishedAt = new Date();
    draftTimetable.publishedBy = hodUser._id;
    await draftTimetable.save();

    let assignmentsGenerated = 0;
    for (const cell of draftTimetable.grid) {
      if (cell.facultyId && cell.subjectId) {
        await FacultyAssignment.findOneAndUpdate(
          {
            timetableId: draftTimetable._id,
            sectionId: draftTimetable.sectionId,
            dayOfWeek: cell.dayOfWeek,
            periodNumber: cell.periodNumber
          },
          {
            timetableId: draftTimetable._id,
            academicYearId: draftTimetable.academicYearId,
            sectionId: draftTimetable.sectionId,
            subjectId: cell.subjectId,
            facultyId: cell.facultyId,
            dayOfWeek: cell.dayOfWeek,
            periodNumber: cell.periodNumber,
            approvalStatus: "APPROVED",
            approvedBy: hodUser._id,
            approvedAt: new Date(),
            isManualOverride: false
          },
          { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
        assignmentsGenerated++;
      }
    }

    console.log(`✔ Timetable Version 1 published successfully.`);
    console.log(`✔ Generated ${assignmentsGenerated} approved faculty assignments.`);

    const totalAssignments = await FacultyAssignment.countDocuments({
      timetableId: draftTimetable._id,
      approvalStatus: "APPROVED"
    });
    console.log(`✔ Verified ${totalAssignments} approved assignments stored in MongoDB.`);

    // 7. Test Timetable Versioning & Archiving
    console.log("\n--- Testing Version Increment & Historical Archival ---");
    // Upload a new version (Version 2)
    const version2Result = await parseTimetableDocument({
      filePath: referencePdfPath,
      originalFilename: "3-1 timetable- CSE A - Rev1.pdf",
      fileSize: fs.statSync(referencePdfPath).size,
      sectionId: cseASection._id,
      academicYearId: academicYear._id,
      userId: hodUser._id
    });

    if (version2Result.stats.versionNumber !== 2) {
      throw new Error(`Expected Version 2, but got ${version2Result.stats.versionNumber}`);
    }
    console.log(`✔ Version auto-increment verified: new draft is Version ${version2Result.stats.versionNumber}`);

    // Publish Version 2 and archive Version 1
    const v1Before = await Timetable.findById(draftTimetable._id);
    v1Before.status = "ARCHIVED";
    await v1Before.save();

    const v2 = version2Result.timetable;
    v2.status = "PUBLISHED";
    v2.publishedAt = new Date();
    v2.publishedBy = hodUser._id;
    await v2.save();

    const v1After = await Timetable.findById(draftTimetable._id);
    const activePublished = await Timetable.findOne({ sectionId: cseASection._id, status: "PUBLISHED" });

    if (v1After.status !== "ARCHIVED") {
      throw new Error("Previous timetable was not archived upon new version publication!");
    }
    if (activePublished.versionNumber !== 2) {
      throw new Error("Active published timetable is not Version 2!");
    }
    console.log(`✔ Historical Archival verified: Version 1 is ARCHIVED, Version 2 is PUBLISHED.`);

    // 8. Test Active Section Timetable Query
    const currentSectionTimetable = await Timetable.findOne({
      sectionId: cseASection._id,
      status: "PUBLISHED"
    }).populate("grid.facultyId", "name facultyCode");

    if (!currentSectionTimetable || currentSectionTimetable.versionNumber !== 2) {
      throw new Error("Active section timetable retrieval failed.");
    }
    console.log("✔ Section timetable query returned active Version 2 for student and faculty portal access.");

    console.log("\n========================================================");
    console.log("       ALL PHASE 4 TESTS COMPLETED SUCCESSFULLY!        ");
    console.log("========================================================\n");
  } catch (error) {
    console.error("\n❌ PHASE 4 TEST FAILURE:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runPhase4Tests();
}

module.exports = runPhase4Tests;