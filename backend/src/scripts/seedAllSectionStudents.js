const fs = require("fs");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const connectDB = require("../config/db");
const { Section, AcademicYear, User } = require("../models");
const {
  parseAndPreviewStudentExcel,
  confirmStudentImportJob
} = require("../services/excelImportService");

dotenv.config();

const seedAllSections = async () => {
  try {
    await connectDB();
    console.log("Seeding all section rosters from reference data...");

    const activeYear = await AcademicYear.findOne({ yearLabel: "2026-27" });
    const hodUser = await User.findOne({ email: "hodcse@svrec.ac.in" });

    const sectionsMap = {
      B: "F:/SVREC/reference data/CSE-V-Sem-B-Section.xlsx",
      C: "F:/SVREC/reference data/CSE-V-Sem-C-Section.xlsx",
      D: "F:/SVREC/reference data/CSE-V-Sem-D-Section.xlsx",
      E: "F:/SVREC/reference data/CSE-V-Sem-E-Section.xlsx"
    };

    for (const [secName, filePath] of Object.entries(sectionsMap)) {
      if (!fs.existsSync(filePath)) {
        console.log(`File not found: ${filePath}`);
        continue;
      }

      const section = await Section.findOne({
        academicYearId: activeYear._id,
        sectionName: secName
      });

      if (!section) {
        console.log(`Section ${secName} not found in DB`);
        continue;
      }

      console.log(`Importing roster for Section CSE-${secName}...`);
      const preview = await parseAndPreviewStudentExcel({
        filePath,
        fileName: `CSE-V-Sem-${secName}-Section.xlsx`,
        fileSize: fs.statSync(filePath).size,
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        uploadedByUserId: hodUser._id,
        sectionId: section._id,
        academicYearId: activeYear._id,
        semesterNumber: 5
      });

      const confirm = await confirmStudentImportJob({
        jobId: preview.jobId,
        confirmedByUserId: hodUser._id,
        filePath
      });

      console.log(
        `  -> Section CSE-${secName}: Processed ${confirm.totalProcessed}, Created ${confirm.createdCount}, Enrolled ${confirm.enrolledCount}`
      );
    }

    console.log("All section student rosters imported successfully!");
  } catch (err) {
    console.error("Seeding sections failed:", err);
  } finally {
    await mongoose.disconnect();
  }
};

seedAllSections();
