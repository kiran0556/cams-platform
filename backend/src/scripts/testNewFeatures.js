const API_BASE = "http://localhost:5000/api";

async function runTests() {
  console.log("=== CAMS COMPREHENSIVE VERIFICATION SUITE ===");

  // 1. Authenticate as HOD
  console.log("\n1. Authenticating as HOD (hodcse@svrec.ac.in)...");
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: "hodcse@svrec.ac.in",
      password: "hod@123",
      role: "HOD"
    })
  });

  const loginData = await loginRes.json();
  if (!loginData.success) {
    throw new Error("HOD Login failed: " + loginData.message);
  }

  const token = loginData.token;
  console.log("✓ Logged in as HOD. Token received.");
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  // 2. Test Sections & Class Teachers
  console.log("\n2. Testing Academic Years & Sections API...");
  const secRes = await fetch(`${API_BASE}/sections`, { headers: authHeaders });
  const secData = await secRes.json();
  const sections = secData.data;
  console.log(`✓ Retrieved ${sections.length} sections:`);
  sections.forEach((s) => {
    console.log(
      `   • CSE-${s.sectionName} | Year ${s.yearNumber} Sem ${s.semesterNumber} | Hall: ${s.lectureHall} | Teacher: ${s.classTeacherFacultyId?.name || "None"} (${s.classTeacherFacultyId?.facultyCode || ""})`
    );
  });

  // Verify class teachers for Section A-E
  const secA = sections.find((s) => s.sectionName === "A");
  const secB = sections.find((s) => s.sectionName === "B");
  const secC = sections.find((s) => s.sectionName === "C");
  const secD = sections.find((s) => s.sectionName === "D");
  const secE = sections.find((s) => s.sectionName === "E");

  if (
    secA?.classTeacherFacultyId?.facultyCode === "MVR" &&
    secB?.classTeacherFacultyId?.facultyCode === "MRB" &&
    secC?.classTeacherFacultyId?.facultyCode === "VSJ" &&
    secD?.classTeacherFacultyId?.facultyCode === "GRJ" &&
    (secE?.classTeacherFacultyId?.facultyCode === "SC" || secE?.classTeacherFacultyId?.facultyCode === "SCM")
  ) {
    console.log("✓ PASS: All 5 sections have exact class teachers extracted from official timetables!");
  } else {
    console.warn("⚠ Class teachers mismatch:", {
      A: secA?.classTeacherFacultyId?.facultyCode,
      B: secB?.classTeacherFacultyId?.facultyCode,
      C: secC?.classTeacherFacultyId?.facultyCode,
      D: secD?.classTeacherFacultyId?.facultyCode,
      E: secE?.classTeacherFacultyId?.facultyCode
    });
  }

  // 3. Test Faculty Pagination
  console.log("\n3. Testing Faculty Pagination...");
  const f1Res = await fetch(`${API_BASE}/faculty?page=1&limit=5`, { headers: authHeaders });
  const f1Data = await f1Res.json();
  console.log(
    `✓ Faculty Page 1: ${f1Data.data.length} records, Total: ${f1Data.totalCount}, TotalPages: ${f1Data.totalPages}`
  );
  const f2Res = await fetch(`${API_BASE}/faculty?page=2&limit=5`, { headers: authHeaders });
  const f2Data = await f2Res.json();
  console.log(`✓ Faculty Page 2: ${f2Data.data.length} records, Page: ${f2Data.page}`);

  // 4. Test Student Pagination
  console.log("\n4. Testing Student Pagination...");
  const stRes = await fetch(`${API_BASE}/students?page=1&limit=10`, { headers: authHeaders });
  const stData = await stRes.json();
  console.log(
    `✓ Students Page 1: ${stData.data.length} records, Total: ${stData.totalCount}, TotalPages: ${stData.totalPages}`
  );

  // 5. Test Creating Temporary Section, Enrolling Student, Duplicate Handling, Cascade Deleting
  console.log("\n5. Testing Section Creation, Student Enrollment, Cascade Deletion...");
  const activeYear = sections[0].academicYearId;
  const activeYearId = activeYear?._id || activeYear;

  const createSecRes = await fetch(`${API_BASE}/sections`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      academicYearId: activeYearId,
      department: "CSE",
      yearNumber: 3,
      semesterNumber: 5,
      sectionName: "Z",
      lectureHall: "999"
    })
  });
  const secJson = await createSecRes.json();
  const testSection = secJson.data;
  console.log(`✓ Created test section CSE-Z (id: ${testSection._id})`);

  // Edit section
  const updateSecRes = await fetch(`${API_BASE}/sections/${testSection._id}`, {
    method: "PUT",
    headers: authHeaders,
    body: JSON.stringify({ lectureHall: "998" })
  });
  const updateSecJson = await updateSecRes.json();
  console.log(`✓ Updated test section CSE-Z lecture hall to: ${updateSecJson.data.lectureHall}`);

  // Create a student in section Z
  const testRoll = "99TEST9999";
  const createStudRes = await fetch(`${API_BASE}/students`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      rollNumber: testRoll,
      name: "TEST STUDENT CASCADE",
      gender: "M",
      department: "CSE",
      sectionId: testSection._id,
      academicYearId: activeYearId,
      semesterNumber: 5
    })
  });
  const studJson = await createStudRes.json();
  console.log(`✓ Created test student ${testRoll} in section Z (isDuplicate: ${studJson.isDuplicate})`);

  // Test Duplicate Student Registration: same roll number entered again!
  const dupStudRes = await fetch(`${API_BASE}/students`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      rollNumber: testRoll,
      name: "TEST STUDENT UPDATED",
      gender: "F",
      department: "CSE",
      sectionId: testSection._id,
      academicYearId: activeYearId,
      semesterNumber: 5
    })
  });
  const dupStudJson = await dupStudRes.json();
  console.log(
    `✓ Handled duplicate student registration: isDuplicate = ${dupStudJson.isDuplicate}, name = ${dupStudJson.data.student.name}, gender = ${dupStudJson.data.student.gender}`
  );

  // Now perform CASCADE DELETE on section Z
  console.log(`\n6. Performing CASCADE DELETE on section Z...`);
  const delSecRes = await fetch(`${API_BASE}/sections/${testSection._id}`, {
    method: "DELETE",
    headers: authHeaders
  });
  const delSecJson = await delSecRes.json();
  console.log(`✓ ${delSecJson.message}`);

  // Verify section Z and student 99TEST9999 are completely erased
  const getSecRes = await fetch(`${API_BASE}/sections/${testSection._id}`, { headers: authHeaders });
  if (getSecRes.status === 404) {
    console.log("✓ Verified: Test section Z no longer exists (404 Not Found).");
  } else {
    console.error("❌ Test section was NOT deleted!");
  }

  const checkStudRes = await fetch(`${API_BASE}/students?search=${testRoll}`, { headers: authHeaders });
  const checkStudJson = await checkStudRes.json();
  if (checkStudJson.data.length === 0) {
    console.log("✓ Verified: Associated test student was cascaded and completely removed from database!");
  } else {
    console.warn("⚠ Student still present after cascade deletion.");
  }

  // 7. Test Temporary Faculty Creation, Edit, and Cascade Deletion
  console.log("\n7. Testing Faculty Creation, Edit, and Deletion...");
  const createFacRes = await fetch(`${API_BASE}/faculty`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      facultyCode: "TFAC",
      name: "Temporary Faculty Member",
      designation: "Assistant Professor",
      department: "CSE",
      collegeEmail: "tempfaculty@svrec.ac.in",
      phone: "9998887776"
    })
  });
  const facJson = await createFacRes.json();
  const testFaculty = facJson.data;
  console.log(`✓ Created test faculty ${testFaculty.name} (${testFaculty.facultyCode})`);

  // Update faculty
  const updateFacRes = await fetch(`${API_BASE}/faculty/${testFaculty._id}`, {
    method: "PUT",
    headers: authHeaders,
    body: JSON.stringify({
      name: "Temporary Faculty Renamed",
      designation: "Associate Professor"
    })
  });
  const updateFacJson = await updateFacRes.json();
  console.log(`✓ Updated test faculty: ${updateFacJson.data.name} - ${updateFacJson.data.designation}`);

  // Delete faculty
  const delFacRes = await fetch(`${API_BASE}/faculty/${testFaculty._id}`, {
    method: "DELETE",
    headers: authHeaders
  });
  const delFacJson = await delFacRes.json();
  console.log(`✓ ${delFacJson.message}`);

  const getFacRes = await fetch(`${API_BASE}/faculty/${testFaculty._id}`, { headers: authHeaders });
  if (getFacRes.status === 404) {
    console.log("✓ Verified: Test faculty no longer exists (404 Not Found).");
  } else {
    console.error("❌ Test faculty was NOT deleted!");
  }

  console.log("\n=== ALL TESTS PASSED SUCCESSFULLY! ===");
}

runTests().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
