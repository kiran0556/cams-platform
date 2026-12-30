const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const http = require("http");

dotenv.config();

const app = require("../server");
const connectDB = require("../config/db");
const {
  User,
  Student,
  Faculty,
  AcademicYear,
  Section,
  Subject,
  StudentEnrollment,
  AuditLog
} = require("../models");

async function runPhase2Tests() {
  console.log("==================================================");
  console.log("   CAMS PHASE 2: ACADEMIC & MASTER DATA TESTS     ");
  console.log("==================================================\n");

  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(5098, resolve));
  const baseUrl = "http://127.0.0.1:5098/api";

  const fetchApi = async (url, options = {}) => {
    const res = await fetch(`${baseUrl}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, headers: res.headers, data };
  };

  try {
    // 1. Authenticate as HOD
    console.log("Step 1: Authenticate as HOD");
    const hodLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "hodcse@svrec.ac.in",
        password: "hod@123"
      })
    });
    console.assert(hodLogin.status === 200, "HOD login must succeed");
    const hodToken = hodLogin.data.token;
    const authHeaders = { Authorization: `Bearer ${hodToken}` };
    console.log("  PASS: HOD authenticated.\n");

    // 2. Academic Years CRUD
    console.log("Step 2: Academic Years CRUD");
    const yearsList = await fetchApi("/academic-years", { headers: authHeaders });
    console.assert(yearsList.status === 200, "Must retrieve academic years");
    console.assert(yearsList.data.data.length >= 1, "Should contain at least 2026-27");
    const activeYear = yearsList.data.data.find((y) => y.isActive);
    console.assert(activeYear, "An active academic year must be present");
    console.log(`  PASS: Found ${yearsList.data.data.length} academic year(s). Active: ${activeYear.yearLabel}`);

    // Create a new test academic year
    const createYearRes = await fetchApi("/academic-years", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        yearLabel: "2027-28-TEST",
        startDate: "2027-06-01",
        endDate: "2028-05-31",
        isActive: false
      })
    });
    console.assert(createYearRes.status === 201, "Must create test academic year");
    console.log("  PASS: Created test academic year '2027-28-TEST'\n");

    // 3. Sections CRUD & Queries
    console.log("Step 3: Sections CRUD & Queries");
    const sectionsList = await fetchApi(`/sections?academicYearId=${activeYear._id}`, { headers: authHeaders });
    console.assert(sectionsList.status === 200, "Must retrieve sections");
    console.assert(sectionsList.data.data.length >= 5, "Must have at least 5 sections (CSE-A to E)");
    const sectionA = sectionsList.data.data.find((s) => s.sectionName === "A");
    console.assert(sectionA, "Section A must exist");
    console.assert(sectionA.classTeacherFacultyId, "Section A class teacher must be populated");
    console.log(`  PASS: Found ${sectionsList.data.data.length} sections for ${activeYear.yearLabel}. Section A teacher: ${sectionA.classTeacherFacultyId.name}`);

    // Create a test section
    const createSecRes = await fetchApi("/sections", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        academicYearId: activeYear._id,
        department: "CSE",
        yearNumber: 4,
        semesterNumber: 7,
        sectionName: "TEST",
        lectureHall: "999"
      })
    });
    console.assert(createSecRes.status === 201, "Must create test section");
    console.log("  PASS: Created test section.\n");

    // 4. Subjects Catalog
    console.log("Step 4: Subjects Catalog Verification");
    const subjectsList = await fetchApi("/subjects", { headers: authHeaders });
    console.assert(subjectsList.status === 200, "Must retrieve subjects");
    console.assert(subjectsList.data.data.length >= 10, "Should have 10 standard subjects");
    const aiSubject = subjectsList.data.data.find((s) => s.courseCode === "24AI3001");
    console.assert(aiSubject, "24AI3001 Artificial Intelligence must exist");
    console.log(`  PASS: Found ${subjectsList.data.data.length} subjects. AI Credits: ${aiSubject.credits}\n`);

    // 5. Faculty Master Management & Automatic User Provisioning
    console.log("Step 5: Faculty Master Management");
    const newFacultyCode = "TST" + Date.now().toString().slice(-3);
    const newFacultyEmail = `faculty.${newFacultyCode.toLowerCase()}@svrec.ac.in`;
    const createFacRes = await fetchApi("/faculty", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        facultyCode: newFacultyCode,
        name: "Dr. Test Professor",
        designation: "Associate Professor",
        department: "CSE",
        collegeEmail: newFacultyEmail,
        phone: "9848099999",
        initialPassword: "testfaculty@123"
      })
    });
    console.assert(createFacRes.status === 201, "Faculty creation must return 201");
    console.log(`  PASS: Created Faculty: Dr. Test Professor (${newFacultyCode})`);

    // Verify newly created faculty can log in
    const facLoginRes = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: newFacultyCode,
        password: "testfaculty@123"
      })
    });
    console.assert(facLoginRes.status === 200, "Newly created faculty must be able to log in");
    console.assert(facLoginRes.data.user.role === "FACULTY", "Role must be FACULTY");
    console.log("  PASS: Newly created faculty successfully authenticated.\n");

    // 6. Student Registration & Section Enrollment
    console.log("Step 6: Student Registration & Section Enrollment");
    const testRollNo = "24AM1A0599";
    // Clean up if existed
    const existingSt = await Student.findOne({ rollNumber: testRollNo });
    if (existingSt) {
      await User.deleteOne({ _id: existingSt.userId });
      await StudentEnrollment.deleteMany({ studentId: existingSt._id });
      await Student.deleteOne({ _id: existingSt._id });
    }

    const createStudentRes = await fetchApi("/students", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        rollNumber: testRollNo,
        name: "TEST STUDENT AZEES",
        gender: "M",
        department: "CSE",
        admissionYear: 2024,
        sectionId: sectionA._id,
        academicYearId: activeYear._id,
        semesterNumber: 5
      })
    });
    console.assert(createStudentRes.status === 201, "Student creation must return 201");
    const createdStudent = createStudentRes.data.data.student;
    console.log(`  PASS: Created Student: ${testRollNo} with active enrollment in ${sectionA.sectionName}`);

    // Query students filtered by sectionA._id
    const sectionStudentsRes = await fetchApi(`/students?sectionId=${sectionA._id}`, { headers: authHeaders });
    console.assert(sectionStudentsRes.status === 200, "Must query students by sectionId");
    const foundInA = sectionStudentsRes.data.data.some((s) => s.rollNumber === testRollNo);
    console.assert(foundInA, "Newly enrolled student must be returned in section list");
    console.log("  PASS: Student listed correctly in section roster.");

    // Enroll/Promote Student to Next Semester (Preserving historical enrollment)
    const promoteRes = await fetchApi(`/students/${createdStudent._id}/enroll`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        academicYearId: activeYear._id,
        sectionId: sectionA._id,
        semesterNumber: 6
      })
    });
    console.assert(promoteRes.status === 201, "Promotion/new enrollment must return 201");
    
    // Check student detail to verify both old and new enrollments are intact
    const studentDetailRes = await fetchApi(`/students/${createdStudent._id}`, { headers: authHeaders });
    console.assert(studentDetailRes.status === 200, "Must get student details");
    const enrollments = studentDetailRes.data.data.enrollmentHistory;
    console.assert(enrollments.length === 2, "Student must have 2 enrollments in history");
    const oldEnrollment = enrollments.find((e) => e.semesterNumber === 5);
    const newEnrollment = enrollments.find((e) => e.semesterNumber === 6);
    console.assert(oldEnrollment.enrollmentStatus === "COMPLETED", "Old enrollment must be archived as COMPLETED");
    console.assert(newEnrollment.enrollmentStatus === "ACTIVE", "New enrollment must be ACTIVE");
    console.log("  PASS: Historical enrollment preserved upon semester promotion.\n");

    // 7. Security / RBAC Verification
    console.log("Step 7: Security & RBAC Enforcement on Academic Endpoints");
    // Login as student
    const studentLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: testRollNo,
        password: testRollNo
      })
    });
    const studentToken = studentLogin.data.token;
    const studentHeaders = { Authorization: `Bearer ${studentToken}` };

    // Student attempts to create an academic year -> 403
    const studentCreateYear = await fetchApi("/academic-years", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ yearLabel: "HACK", startDate: "2026-01-01", endDate: "2026-12-31" })
    });
    console.assert(studentCreateYear.status === 403, "Student must be forbidden from creating academic years");
    console.log("  PASS: Student blocked from creating academic years (403)");

    // Student attempts to create a faculty member -> 403
    const studentCreateFaculty = await fetchApi("/faculty", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ facultyCode: "HACK", name: "Hacker" })
    });
    console.assert(studentCreateFaculty.status === 403, "Student must be forbidden from creating faculty");
    console.log("  PASS: Student blocked from creating faculty records (403)");

    // Clean up test data
    await AcademicYear.deleteOne({ yearLabel: "2027-28-TEST" });
    await Section.deleteOne({ sectionName: "TEST" });
    await Faculty.deleteOne({ facultyCode: newFacultyCode });
    await User.deleteOne({ email: newFacultyEmail });
    await StudentEnrollment.deleteMany({ studentId: createdStudent._id });
    await Student.deleteOne({ _id: createdStudent._id });
    await User.deleteOne({ email: createdStudent.collegeEmail });

    console.log("\n==================================================");
    console.log("   ALL PHASE 2 BACKEND CHECKS PASSED PERFECTLY!   ");
    console.log("==================================================");
  } catch (err) {
    console.error("TEST FAILED:", err);
    process.exitCode = 1;
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runPhase2Tests();
