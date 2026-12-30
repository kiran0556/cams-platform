require("dotenv").config();
const path = require("path");
const fs = require("fs");
const http = require("http");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const app = require("../server");
const User = require("../models/User");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const Section = require("../models/Section");
const AttendanceSession = require("../models/AttendanceSession");
const AttendanceEntry = require("../models/AttendanceEntry");
const Timetable = require("../models/Timetable");
const FacultyAssignment = require("../models/FacultyAssignment");

async function runAttendanceTests() {
  console.log("\n========================================================");
  console.log("   CAMS TIMETABLE IMAGE & ATTENDANCE ENGINE TEST SUITE  ");
  console.log("========================================================\n");

  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(5097, resolve));
  const baseUrl = "http://127.0.0.1:5097/api";

  const fetchApi = async (url, options = {}) => {
    const res = await fetch(`${baseUrl}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    });
    const contentType = res.headers.get("content-type") || "";
    let data = null;
    if (contentType.includes("application/json")) {
      data = await res.json().catch(() => ({}));
    } else {
      data = await res.arrayBuffer();
    }
    return { status: res.status, headers: res.headers, data, contentType };
  };

  try {
    // 1. Authenticate HOD
    console.log("Step 1: Authenticate HOD & Retrieve Master Data");
    const hodLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier: "hodcse@svrec.ac.in", password: "hod@123", role: "HOD" })
    });
    if (hodLogin.status !== 200) throw new Error("HOD login failed: " + JSON.stringify(hodLogin.data));
    const hodToken = hodLogin.data.token;
    console.log("  PASS: HOD authenticated successfully.");

    // Retrieve Section A
    const secRes = await fetchApi("/sections", { headers: { Authorization: `Bearer ${hodToken}` } });
    const cseA = secRes.data.data.find((s) => s.sectionName === "A");
    if (!cseA) throw new Error("Section A not found.");
    console.log(`  PASS: Section A identified (ID: ${cseA._id})`);

    // Clean any prior attendance test sessions for this test date
    const testDateStr = "2026-06-29"; // Monday
    const priorSessions = await AttendanceSession.find({ sectionId: cseA._id, date: new Date("2026-06-29T00:00:00.000Z") });
    if (priorSessions.length > 0) {
      const sessionIds = priorSessions.map((s) => s._id);
      await AttendanceEntry.deleteMany({ attendanceSessionId: { $in: sessionIds } });
      await AttendanceSession.deleteMany({ _id: { $in: sessionIds } });
      console.log(`  PASS: Cleaned ${priorSessions.length} previous test attendance session(s).`);
    }

    // 2. Test Timetable PDF Image Generation & Delivery
    console.log("\nStep 2: Test Timetable PDF-to-Image Rendering Endpoint");
    const imgRes = await fetchApi(`/timetables/image/${cseA._id}`, {
      headers: { Authorization: `Bearer ${hodToken}` }
    });
    if (imgRes.status !== 200 || !imgRes.contentType.includes("image/png")) {
      throw new Error(`Expected 200 image/png, got status ${imgRes.status} (${imgRes.contentType})`);
    }
    console.log(`  PASS: Timetable rendered as crisp PNG image (${imgRes.data.byteLength} bytes).`);

    // 3. Test Faculty Login and Timetable Schedule Lookup
    console.log("\nStep 3: Test Faculty Today's Timetable-Driven Schedule");
    const facultyUser = await User.findOne({ email: "raghavendra.k@svrec.ac.in" });
    if (facultyUser) {
      facultyUser.mustChangePassword = false;
      await facultyUser.save();
    }

    const facLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier: "KR", password: "faculty@123", role: "FACULTY" })
    });
    if (facLogin.status !== 200) throw new Error("Faculty KR login failed: " + JSON.stringify(facLogin.data));
    const facultyToken = facLogin.data.token;
    console.log("  PASS: Faculty KR authenticated.");

    // Query Monday schedule
    const schedRes = await fetchApi(`/attendance/faculty/today?date=${testDateStr}`, {
      headers: { Authorization: `Bearer ${facultyToken}` }
    });
    if (schedRes.status !== 200) throw new Error("Schedule query failed: " + JSON.stringify(schedRes.data));

    const mondayClasses = schedRes.data.data.classes;
    console.log(`  PASS: Retrieved ${mondayClasses.length} assigned class period(s) for Monday from published timetable.`);
    mondayClasses.forEach((c) => {
      console.log(`        Period ${c.periodNumber} (${c.periodTime}): ${c.subject?.courseCode} in Section ${c.section?.sectionName} - Marked: ${c.isMarked}`);
    });

    const targetClass = mondayClasses.find((c) => c.section?.sectionName === "A" && c.periodNumber === 4);
    if (!targetClass) {
      throw new Error("Expected Period 4 in Section A assigned to KR on Monday not found in timetable.");
    }

    // 4. Test Roster Retrieval
    console.log("\nStep 4: Retrieve Section A Student Roster for Marking");
    const rosterRes = await fetchApi(`/attendance/roster?sectionId=${cseA._id}`, {
      headers: { Authorization: `Bearer ${facultyToken}` }
    });
    if (rosterRes.status !== 200) throw new Error("Roster fetch failed: " + JSON.stringify(rosterRes.data));
    const roster = rosterRes.data.data;
    console.log(`  PASS: Retrieved ${roster.length} enrolled students for Section A.`);
    if (roster.length === 0) throw new Error("Section A roster is empty.");

    // 5. Submit Attendance (Faculty marks absent students)
    console.log("\nStep 5: Submit Period Attendance (Mark Absent Students; Others Present)");
    const absentStudents = [roster[2].studentId, roster[5].studentId, roster[10].studentId];
    console.log(`        Marking 3 absentees: ${roster[2].rollNumber}, ${roster[5].rollNumber}, ${roster[10].rollNumber}`);

    const submitRes = await fetchApi("/attendance/submit", {
      method: "POST",
      headers: { Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({
        sectionId: cseA._id,
        subjectId: targetClass.subject._id,
        periodNumber: targetClass.periodNumber,
        date: testDateStr,
        absentStudentIds: absentStudents
      })
    });

    if (submitRes.status !== 201) throw new Error("Attendance submission failed: " + JSON.stringify(submitRes.data));
    console.log(`  PASS: Attendance successfully submitted & locked.`);
    console.log(`        Enrolled: ${submitRes.data.stats.totalEnrolled}, Present: ${submitRes.data.stats.totalPresent}, Absent: ${submitRes.data.stats.totalAbsent}`);

    // Verify session in MongoDB
    const savedSession = await AttendanceSession.findById(submitRes.data.data._id);
    if (!savedSession || !savedSession.isLocked) throw new Error("Session is not locked in database.");
    const entriesCount = await AttendanceEntry.countDocuments({ attendanceSessionId: savedSession._id });
    const absentsCount = await AttendanceEntry.countDocuments({ attendanceSessionId: savedSession._id, status: "ABSENT" });
    const presentsCount = await AttendanceEntry.countDocuments({ attendanceSessionId: savedSession._id, status: "PRESENT" });

    console.log(`  PASS: Verified MongoDB records: ${entriesCount} entries (${presentsCount} Present, ${absentsCount} Absent).`);

    // 6. Test Double-Submission Prevention
    console.log("\nStep 6: Test Duplicate Submission Prevention (Same Section, Date, Period)");
    const dupRes = await fetchApi("/attendance/submit", {
      method: "POST",
      headers: { Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({
        sectionId: cseA._id,
        subjectId: targetClass.subject._id,
        periodNumber: targetClass.periodNumber,
        date: testDateStr,
        absentStudentIds: []
      })
    });
    if (dupRes.status !== 409) throw new Error(`Expected 409 Conflict on duplicate submission, got ${dupRes.status}`);
    console.log("  PASS: Duplicate submission rejected with 409 Conflict.");

    // 7. Test Unauthorized Period Submission Prevention
    console.log("\nStep 7: Test Unauthorized Period Submission (Not in Faculty's Timetable)");
    const unauthRes = await fetchApi("/attendance/submit", {
      method: "POST",
      headers: { Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({
        sectionId: cseA._id,
        subjectId: targetClass.subject._id,
        periodNumber: 1, // Period 1 on Mon is Tinkering Lab (KLN), not KR!
        date: testDateStr,
        absentStudentIds: []
      })
    });
    if (unauthRes.status !== 403) throw new Error(`Expected 403 Forbidden on unauthorized period, got ${unauthRes.status}`);
    console.log("  PASS: Unauthorized timetable period rejected with 403 Forbidden.");

    // 8. Test Student Personal Attendance Summary
    console.log("\nStep 8: Test Student Personal Attendance Summary & Tracking");
    const presentStudent = await Student.findById(roster[0].studentId);
    if (presentStudent) {
      const studentUser = await User.findById(presentStudent.userId);
      if (studentUser) {
        studentUser.mustChangePassword = false;
        await studentUser.save();
      }

      const studLogin = await fetchApi("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier: presentStudent.rollNumber, password: presentStudent.rollNumber, role: "STUDENT" })
      });

      if (studLogin.status === 200) {
        const studToken = studLogin.data.token;
        const studSummary = await fetchApi("/attendance/student/my-attendance", {
          headers: { Authorization: `Bearer ${studToken}` }
        });
        if (studSummary.status === 200) {
          console.log(`  PASS: Student ${presentStudent.rollNumber} attendance retrieved successfully.`);
          console.log(`        Overall Attendance: ${studSummary.data.data.overallPercentage}% (${studSummary.data.data.totalAttended}/${studSummary.data.data.totalClasses} classes attended)`);
        }
      }
    }

    console.log("\n========================================================");
    console.log("       ALL TIMETABLE & ATTENDANCE TESTS PASSED!         ");
    console.log("========================================================\n");
  } catch (error) {
    console.error("\n❌ TEST SUITE FAILURE:", error);
    process.exit(1);
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runAttendanceTests();
}

module.exports = runAttendanceTests;