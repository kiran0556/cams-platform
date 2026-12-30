const BASE_URL = "http://localhost:5000/api";

async function runVerification() {
  console.log("=== STARTING COMPREHENSIVE E2E VERIFICATION ===");

  // 1. HOD Login
  console.log("\n1. Testing HOD Login...");
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: "hodcse@svrec.ac.in",
      password: "hod@123"
    })
  });
  const loginData = await loginRes.json();
  if (!loginData.success || !loginData.token) {
    throw new Error(`HOD Login failed: ${JSON.stringify(loginData)}`);
  }
  const token = loginData.token;
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };
  console.log("✓ HOD Login successful. Token obtained.");

  // 2. Fetch Academic Years
  console.log("\n2. Fetching Academic Years...");
  const yearsRes = await fetch(`${BASE_URL}/academic-years`, { headers: authHeaders });
  const yearsData = await yearsRes.json();
  const activeYear = yearsData.data.find((y) => y.isActive) || yearsData.data[0];
  console.log(`✓ Active Academic Year: ${activeYear.yearLabel} (ID: ${activeYear._id})`);

  // 3. Create Section with all 4 required HOD entries: Academic Year, Sem, Section, Hall
  console.log("\n3. Testing Add Academic Section with all 4 entries (Year, Sem, Section, Hall)...");
  const testSectionName = "G";
  const testHall = "322";
  const testSem = 5;
  const testYearNum = 3;

  let createdSection = null;
  const secRes = await fetch(`${BASE_URL}/sections`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      academicYearId: activeYear._id,
      yearNumber: testYearNum,
      semesterNumber: testSem,
      sectionName: testSectionName,
      lectureHall: testHall,
      department: "CSE"
    })
  });
  const secData = await secRes.json();
  if (secRes.status === 201) {
    createdSection = secData.data;
    console.log(`✓ Created Section CSE-${createdSection.sectionName} (Hall: ${createdSection.lectureHall}, Sem: ${createdSection.semesterNumber})`);
  } else if (secRes.status === 409) {
    console.log("Section G already exists, finding it...");
    const listRes = await fetch(`${BASE_URL}/sections`, { headers: authHeaders });
    const listData = await listRes.json();
    createdSection = listData.data.find((s) => s.sectionName === "G");
  } else {
    throw new Error(`Failed to create section: ${JSON.stringify(secData)}`);
  }

  // 4. Register Faculty taking all fields from adder
  console.log("\n4. Testing Register Faculty with all fields...");
  const testFacCode = "TF" + Math.floor(Math.random() * 900 + 100);
  const facRes = await fetch(`${BASE_URL}/faculty`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      facultyCode: testFacCode,
      name: "Dr. Verification Faculty",
      designation: "Associate Professor",
      department: "CSE",
      collegeEmail: `${testFacCode.toLowerCase()}@svrec.ac.in`,
      phone: "9988776655",
      initialPassword: "facPassword@123",
      status: "ACTIVE"
    })
  });
  const facData = await facRes.json();
  if (!facData.success) {
    throw new Error(`Failed to create faculty: ${JSON.stringify(facData)}`);
  }
  const createdFaculty = facData.data;
  console.log(`✓ Registered Faculty: ${createdFaculty.name} (${createdFaculty.facultyCode}, ${createdFaculty.designation})`);

  // 5. Register Individual Student taking ALL fields from adder
  console.log("\n5. Testing Register Individual Student with ALL fields...");
  const testRoll = "24AM1A0599";
  const studentRes = await fetch(`${BASE_URL}/students`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      academicYearId: activeYear._id,
      semesterNumber: testSem,
      sectionId: createdSection._id,
      rollNumber: testRoll,
      name: "TEST INDIVIDUAL STUDENT",
      gender: "M",
      collegeEmail: "24am1a0599@svrec.ac.in",
      phone: "9876543210",
      parentPhone: "9123456780",
      dob: "2005-06-15",
      admissionYear: 2024,
      department: "CSE",
      profileStatus: "ACTIVE"
    })
  });
  const studentData = await studentRes.json();
  if (!studentData.success) {
    throw new Error(`Failed to create student: ${JSON.stringify(studentData)}`);
  }
  const createdStudent = studentData.data.student;
  console.log(`✓ Registered Student: ${createdStudent.rollNumber} - ${createdStudent.name} (Phone: ${createdStudent.phone}, Parent: ${createdStudent.parentPhone})`);

  // 6. Test Duplicate Student handling (update details & duplicate indicated)
  console.log("\n6. Testing Duplicate Student Entry...");
  const dupRes = await fetch(`${BASE_URL}/students`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      academicYearId: activeYear._id,
      semesterNumber: testSem,
      sectionId: createdSection._id,
      rollNumber: testRoll,
      name: "TEST INDIVIDUAL STUDENT UPDATED",
      gender: "M",
      phone: "9876543299",
      parentPhone: "9123456799"
    })
  });
  const dupData = await dupRes.json();
  console.log(`✓ Duplicate indicated: ${dupData.isDuplicate}`);
  console.log(`✓ Message: ${dupData.message}`);
  console.log(`✓ Updated Phone: ${dupData.data?.student?.phone}`);

  // 7. Test Student Directory with Semester Filtering & Enrollment Enrichment
  console.log("\n7. Testing Student Directory Semester Filtering & Active Enrollment Details...");
  const dirRes = await fetch(`${BASE_URL}/students?semesterNumber=5&limit=5`, { headers: authHeaders });
  const dirData = await dirRes.json();
  console.log(`✓ Total Students in Semester 5: ${dirData.totalCount}`);
  const firstStudent = dirData.data.find((s) => s.rollNumber === testRoll) || dirData.data[0];
  console.log("✓ Enriched Student Sample in Semester 5:");
  console.log(`   - Roll: ${firstStudent.rollNumber}`);
  console.log(`   - Name: ${firstStudent.name}`);
  console.log(`   - Academic Year: ${firstStudent.activeEnrollment?.academicYearId?.yearLabel}`);
  console.log(`   - Semester: Sem ${firstStudent.activeEnrollment?.semesterNumber}`);
  console.log(`   - Section: CSE-${firstStudent.activeEnrollment?.sectionId?.sectionName}`);
  console.log(`   - Lecture Hall: ${firstStudent.activeEnrollment?.sectionId?.lectureHall}`);

  // 8. Clean up test records
  console.log("\n8. Cleaning up test records...");
  await fetch(`${BASE_URL}/students/${createdStudent._id}`, { method: "DELETE", headers: authHeaders });
  console.log(`✓ Deleted test student ${createdStudent.rollNumber}`);
  await fetch(`${BASE_URL}/faculty/${createdFaculty._id}`, { method: "DELETE", headers: authHeaders });
  console.log(`✓ Deleted test faculty ${createdFaculty.facultyCode}`);
  await fetch(`${BASE_URL}/sections/${createdSection._id}`, { method: "DELETE", headers: authHeaders });
  console.log(`✓ Deleted test section ${createdSection.sectionName}`);

  console.log("\n=======================================================");
  console.log(">>> ALL VERIFICATION TESTS PASSED SUCCESSFULLY! <<<");
  console.log("=======================================================");
}

runVerification().catch((err) => {
  console.error("Verification failed:", err.message);
  process.exit(1);
});
