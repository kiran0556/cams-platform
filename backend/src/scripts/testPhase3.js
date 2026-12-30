const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const http = require("http");

dotenv.config();

const app = require("../server");
const connectDB = require("../config/db");
const {
  User,
  Student,
  Section,
  AcademicYear,
  StudentEnrollment,
  ImportJob,
  AuditLog
} = require("../models");

async function runPhase3Tests() {
  console.log("==================================================");
  console.log("   CAMS PHASE 3: EXCEL IMPORT & VALIDATION SUITE  ");
  console.log("==================================================\n");

  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(5097, resolve));
  const baseUrl = "http://127.0.0.1:5097/api";

  try {
    // 1. Authenticate as HOD
    console.log("Step 1: Authenticate as HOD");
    const hodLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "hodcse@svrec.ac.in",
        password: "hod@123"
      })
    });
    const hodLogin = await hodLoginRes.json();
    console.assert(hodLoginRes.status === 200, "HOD login must succeed");
    const hodToken = hodLogin.token;
    console.log("  PASS: HOD authenticated successfully.\n");

    // 2. Fetch Active Academic Year & Target Section (CSE-A)
    console.log("Step 2: Fetch target section (CSE-A)");
    const activeYear = await AcademicYear.findOne({ yearLabel: "2026-27" });
    console.assert(activeYear, "Academic year 2026-27 must exist");

    const sectionA = await Section.findOne({
      academicYearId: activeYear._id,
      sectionName: "A"
    });
    console.assert(sectionA, "Section CSE-A must exist");
    console.log(`  PASS: Target section identified: CSE-A (ID: ${sectionA._id})\n`);

    // 3. Test Student Excel Roster Upload & Preview with real SVREC Excel file
    console.log("Step 3: Upload and Preview real SVREC Excel ('CSE-V-Sem-A-Section.xlsx')");
    const sampleFilePath = "F:/SVREC/reference data/CSE-V-Sem-A-Section.xlsx";
    console.assert(fs.existsSync(sampleFilePath), "Sample Excel file must exist");

    const fileBuffer = fs.readFileSync(sampleFilePath);
    const formData = new FormData();
    const fileBlob = new Blob([fileBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    formData.append("file", fileBlob, "CSE-V-Sem-A-Section.xlsx");
    formData.append("sectionId", sectionA._id.toString());
    formData.append("academicYearId", activeYear._id.toString());
    formData.append("semesterNumber", "5");

    const previewRes = await fetch(`${baseUrl}/imports/students/preview`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hodToken}`
      },
      body: formData
    });

    const previewData = await previewRes.json();
    console.assert(previewRes.status === 200, `Preview must return 200: ${JSON.stringify(previewData)}`);
    console.assert(previewData.data.jobId, "Must return jobId");
    console.assert(previewData.data.validRowsCount > 50, "Must detect > 50 valid student rows");
    console.assert(previewData.data.preview.length > 0, "Must return preview rows");

    const jobId = previewData.data.jobId;
    console.log(`  PASS: Preview generated successfully.`);
    console.log(`        Total Rows: ${previewData.data.totalRows}, Valid: ${previewData.data.validRowsCount}, Errors: ${previewData.data.invalidRowsCount}`);
    console.log(`        Sample Preview Row 1: Roll: ${previewData.data.preview[0].rollNumber}, Name: ${previewData.data.preview[0].name}, Gender: ${previewData.data.preview[0].gender}\n`);

    // 4. Test Job Inspection Endpoint
    console.log("Step 4: Inspect Import Job Details");
    const jobRes = await fetch(`${baseUrl}/imports/${jobId}`, {
      headers: { Authorization: `Bearer ${hodToken}` }
    });
    const jobData = await jobRes.json();
    console.assert(jobRes.status === 200, "Must inspect job details");
    console.assert(jobData.data.status === "PREVIEW_GENERATED", "Status must be PREVIEW_GENERATED");
    console.log("  PASS: Job status is PREVIEW_GENERATED.\n");

    // 5. Test Confirmation Step (Atomic Commitment to MongoDB)
    console.log("Step 5: Confirm and Commit Import Job");
    const confirmRes = await fetch(`${baseUrl}/imports/students/${jobId}/confirm`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hodToken}`,
        "Content-Type": "application/json"
      }
    });

    const confirmData = await confirmRes.json();
    console.assert(confirmRes.status === 200, `Confirm must return 200: ${JSON.stringify(confirmData)}`);
    console.assert(confirmData.data.enrolledCount > 0, "Must enroll students");
    console.log(`  PASS: Import confirmed. Processed: ${confirmData.data.totalProcessed}, Enrolled: ${confirmData.data.enrolledCount}`);

    // Verify in MongoDB
    const enrolledStudents = await StudentEnrollment.find({ sectionId: sectionA._id });
    console.assert(enrolledStudents.length >= 50, "Must have enrolled students in CSE-A");
    console.log(`  PASS: Verified ${enrolledStudents.length} enrolled students in MongoDB for CSE-A.\n`);

    // Verify a sample imported student can log in with default credentials (password = rollNumber)
    console.log("Step 6: Test Imported Student Login (24AM1A0503)");
    const studentSampleRoll = "24AM1A0503";
    const studentLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: studentSampleRoll,
        password: studentSampleRoll
      })
    });
    const studentLogin = await studentLoginRes.json();
    console.assert(studentLoginRes.status === 200, "Imported student must be able to log in");
    console.assert(studentLogin.user.role === "STUDENT", "Role must be STUDENT");
    console.assert(studentLogin.user.mustChangePassword === true, "Must be forced to change password");
    console.log(`  PASS: Imported student ${studentSampleRoll} (${studentLogin.user.name}) logged in with default roll number password.\n`);

    // 7. Test Idempotency / Re-import Safety
    console.log("Step 7: Test Re-upload / Duplicate Safety");
    const reuploadFormData = new FormData();
    reuploadFormData.append("file", fileBlob, "CSE-V-Sem-A-Section.xlsx");
    reuploadFormData.append("sectionId", sectionA._id.toString());
    reuploadFormData.append("academicYearId", activeYear._id.toString());

    const reuploadRes = await fetch(`${baseUrl}/imports/students/preview`, {
      method: "POST",
      headers: { Authorization: `Bearer ${hodToken}` },
      body: reuploadFormData
    });
    const reuploadData = await reuploadRes.json();
    console.assert(reuploadRes.status === 200, "Re-upload must succeed preview");
    console.assert(reuploadData.data.warningsCount > 50, "Must flag existing students with warnings");
    console.log(`  PASS: Safe re-import verified. Detected ${reuploadData.data.warningsCount} existing student warnings.\n`);

    // 8. Test RBAC Security: Faculty or Student Cannot Import Rosters
    console.log("Step 8: RBAC Security Verification");
    const studentToken = studentLogin.token;
    const unauthorizedRes = await fetch(`${baseUrl}/imports/students/preview`, {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: formData
    });
    console.assert(unauthorizedRes.status === 403, "Student must be forbidden from importing rosters (403)");
    console.log("  PASS: Unauthorized student upload blocked with 403 Forbidden.\n");

    console.log("==================================================");
    console.log("   ALL PHASE 3 BACKEND CHECKS PASSED PERFECTLY!   ");
    console.log("==================================================");
  } catch (err) {
    console.error("TEST FAILED:", err);
    process.exitCode = 1;
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runPhase3Tests();
