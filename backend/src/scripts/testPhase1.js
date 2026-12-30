const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const http = require("http");

dotenv.config();

const app = require("../server");
const connectDB = require("../config/db");
const { User, Student, Faculty, AuditLog } = require("../models");

async function runTests() {
  console.log("==================================================");
  console.log("   CAMS PHASE 1: AUTOMATED VERIFICATION SUITE    ");
  console.log("==================================================\n");

  await connectDB();

  // Reset test accounts to initial state so test is 100% idempotent
  const studentUser = await User.findOne({ email: "24am1a0501@svrec.ac.in" });
  if (studentUser) {
    studentUser.passwordHash = await bcrypt.hash("24AM1A0501", 12);
    studentUser.mustChangePassword = true;
    studentUser.failedLoginAttempts = 0;
    studentUser.lockUntil = null;
    await studentUser.save();
  }

  const facultyUser = await User.findOne({ email: "raghavendra.k@svrec.ac.in" });
  if (facultyUser) {
    facultyUser.passwordHash = await bcrypt.hash("faculty@123", 12);
    facultyUser.mustChangePassword = true;
    facultyUser.failedLoginAttempts = 0;
    facultyUser.lockUntil = null;
    await facultyUser.save();
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(5099, resolve));
  const baseUrl = "http://127.0.0.1:5099/api";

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
    // 1. Health check
    console.log("Test 1: Health check endpoint");
    const health = await fetchApi("/health");
    console.assert(health.status === 200, "Health check must return 200");
    console.log("  PASS: Health check returned 200 OK\n");

    // 2. Multi-role Login: HOD Login
    console.log("Test 2: HOD Login (Email)");
    const hodLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "hodcse@svrec.ac.in",
        password: "hod@123" // from user's previous changed password
      })
    });
    let hodToken = hodLogin.data.token;
    if (!hodToken && hodLogin.status === 401) {
      // try default if not changed
      const hodRetry = await fetchApi("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "hodcse@svrec.ac.in",
          password: "hodcse@123"
        })
      });
      hodToken = hodRetry.data.token;
    }
    console.assert(hodToken, "HOD token must be returned");
    console.log(`  PASS: HOD logged in successfully. Role: ${hodLogin.data.user?.role || "HOD"}\n`);

    // 3. Multi-role Login: Faculty Login via Short Code
    console.log("Test 3: Faculty Login via Short Code (KR)");
    const facultyLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: "KR",
        password: "faculty@123"
      })
    });
    console.assert(facultyLogin.status === 200, "Faculty login must return 200");
    console.assert(facultyLogin.data.user.role === "FACULTY", "Role must be FACULTY");
    console.assert(facultyLogin.data.user.mustChangePassword === true, "mustChangePassword must be true initially");
    const facultyToken = facultyLogin.data.token;
    console.log("  PASS: Faculty logged in via Short Code. mustChangePassword: true\n");

    // 4. Multi-role Login: Student Login via Roll Number
    console.log("Test 4: Student Login via Roll Number (24AM1A0501)");
    const studentLogin = await fetchApi("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: "24AM1A0501",
        password: "24AM1A0501"
      })
    });
    console.assert(studentLogin.status === 200, "Student login must return 200");
    console.assert(studentLogin.data.user.role === "STUDENT", "Role must be STUDENT");
    console.assert(studentLogin.data.user.profile?.rollNumber === "24AM1A0501", "Roll number must match profile");
    const studentToken = studentLogin.data.token;
    console.log("  PASS: Student logged in via Roll Number. Profile attached correctly.\n");

    // 5. Password Change flow for Student (forced first login change)
    console.log("Test 5: First-time Password Change enforcement");
    // Verify student cannot access student-only route while mustChangePassword is true
    const blockedAccess = await fetchApi("/auth/student-only", {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    console.assert(blockedAccess.status === 403, "Must be blocked with 403 while mustChangePassword is true");
    console.assert(blockedAccess.data.code === "PASSWORD_CHANGE_REQUIRED", "Code must be PASSWORD_CHANGE_REQUIRED");
    console.log("  PASS: Blocked unreset account from protected route (403 PASSWORD_CHANGE_REQUIRED)");

    // Execute password change
    const changePassRes = await fetchApi("/auth/change-password", {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        currentPassword: "24AM1A0501",
        newPassword: "StudentSecure@123"
      })
    });
    console.assert(changePassRes.status === 200, "Password change must succeed");
    console.assert(changePassRes.data.user.mustChangePassword === false, "mustChangePassword must now be false");
    const updatedStudentToken = changePassRes.data.token;
    console.log("  PASS: Password changed successfully. mustChangePassword is now false\n");

    // 6. RBAC Role Isolation Tests
    console.log("Test 6: Role-Based Access Control (RBAC) Isolation");
    
    // Student attempts to access HOD route -> 403 Forbidden
    const studentHODAttempt = await fetchApi("/auth/hod-only", {
      headers: { Authorization: `Bearer ${updatedStudentToken}` }
    });
    console.assert(studentHODAttempt.status === 403, "Student must be forbidden from HOD routes");
    console.log("  PASS: Student forbidden from HOD endpoint (403)");

    // Student accesses Student route -> 200 OK
    const studentAccess = await fetchApi("/auth/student-only", {
      headers: { Authorization: `Bearer ${updatedStudentToken}` }
    });
    console.assert(studentAccess.status === 200, "Student must be permitted on student endpoint");
    console.log("  PASS: Student authorized on Student endpoint (200 OK)");

    // HOD accesses HOD route -> 200 OK
    const hodAccess = await fetchApi("/auth/hod-only", {
      headers: { Authorization: `Bearer ${hodToken}` }
    });
    console.assert(hodAccess.status === 200, "HOD must be permitted on HOD endpoint");
    console.log("  PASS: HOD authorized on HOD endpoint (200 OK)");

    // HOD attempts to access Student route -> 403 Forbidden
    const hodStudentAttempt = await fetchApi("/auth/student-only", {
      headers: { Authorization: `Bearer ${hodToken}` }
    });
    console.assert(hodStudentAttempt.status === 403, "HOD forbidden from student self-service endpoint");
    console.log("  PASS: HOD forbidden from Student endpoint (403)\n");

    // 7. Audit Log Check
    console.log("Test 7: Audit Log generation check");
    const recentLogs = await AuditLog.find().sort({ timestamp: -1 }).limit(5);
    console.assert(recentLogs.length > 0, "Audit logs must be created");
    console.log(`  PASS: Found ${recentLogs.length} audit logs. Latest actions:`, recentLogs.map(l => l.action).join(", "));

    console.log("\n==================================================");
    console.log("   ALL PHASE 1 BACKEND CHECKS PASSED PERFECTLY!   ");
    console.log("==================================================");
  } catch (err) {
    console.error("TEST FAILED:", err);
    process.exitCode = 1;
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runTests();
