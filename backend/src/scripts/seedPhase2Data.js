const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const {
  AcademicYear,
  Section,
  Subject,
  Faculty,
  User
} = require("../models");

dotenv.config();

const seedPhase2Data = async () => {
  try {
    await connectDB();
    console.log("Seeding Phase 2 master academic data for SVREC CSE...");

    // 1. Academic Year: 2026-27
    let academicYear = await AcademicYear.findOne({ yearLabel: "2026-27" });
    if (!academicYear) {
      academicYear = await AcademicYear.create({
        yearLabel: "2026-27",
        startDate: new Date("2026-06-29"),
        endDate: new Date("2027-05-31"),
        isActive: true
      });
      console.log("Created Academic Year: 2026-27 (Active)");
    } else {
      academicYear.isActive = true;
      await academicYear.save();
      console.log("Academic Year 2026-27 already exists.");
    }

    // 2. Faculty Master from official timetable
    const facultyMasterData = [
      { code: "NMMH", name: "Mr. N.Md. Mohasinul Huq", designation: "Assistant Professor", email: "mohasinulhuq@svrec.ac.in", phone: "9848012345" },
      { code: "KR", name: "Mr. Kadiyala Raghavendra", designation: "Assistant Professor", email: "raghavendra.k@svrec.ac.in", phone: "9848012346" },
      { code: "SIJ", name: "Mrs. S. Indhuja", designation: "Assistant Professor", email: "indhuja.s@svrec.ac.in", phone: "9848012347" },
      { code: "KLN", name: "Dr. K. Lakshminarasimha", designation: "Associate Professor", email: "lakshminarasimha.k@svrec.ac.in", phone: "9848012348" },
      { code: "SML", name: "Mr. S. Maddilety", designation: "Assistant Professor", email: "maddilety.s@svrec.ac.in", phone: "9848012349" },
      { code: "PNR", name: "Mr. P. Nagarjuna Reddy", designation: "Assistant Professor", email: "nagarjunareddy.p@svrec.ac.in", phone: "9848012350" },
      { code: "MVR", name: "Mr. Maraboina Venkata Ramana", designation: "Assistant Professor", email: "venkataramana.m@svrec.ac.in", phone: "9848012351" },
      { code: "PSM", name: "Mr. P. Shashidhar Mahadev", designation: "Trainer", email: "shashidhar.p@svrec.ac.in", phone: "9848012352" }
    ];

    const facultyMap = {};

    for (const f of facultyMasterData) {
      let faculty = await Faculty.findOne({ facultyCode: f.code });
      if (!faculty) {
        let user = await User.findOne({ email: f.email });
        if (!user) {
          const passwordHash = await bcrypt.hash("faculty@123", 12);
          user = await User.create({
            name: f.name,
            email: f.email,
            passwordHash,
            role: "FACULTY",
            mustChangePassword: true,
            isActive: true,
            profileModel: "Faculty"
          });
        }

        faculty = await Faculty.create({
          userId: user._id,
          facultyCode: f.code,
          name: f.name,
          designation: f.designation,
          department: "CSE",
          collegeEmail: f.email,
          phone: f.phone,
          status: "ACTIVE"
        });

        user.profileRef = faculty._id;
        await user.save();
        console.log(`Created Faculty: ${f.name} (${f.code})`);
      }
      facultyMap[f.code] = faculty;
    }

    // 3. Sections: CSE-A through CSE-E (III Year, V Semester)
    const sectionNames = ["A", "B", "C", "D", "E"];
    const sectionLectureHalls = { A: "316", B: "317", C: "318", D: "319", E: "320" };

    for (const sName of sectionNames) {
      let section = await Section.findOne({
        academicYearId: academicYear._id,
        department: "CSE",
        semesterNumber: 5,
        sectionName: sName
      });

      if (!section) {
        section = await Section.create({
          academicYearId: academicYear._id,
          department: "CSE",
          yearNumber: 3,
          semesterNumber: 5,
          sectionName: sName,
          sectionCode: `B.Tech – V Sem – CSE ${sName}/S`,
          classTeacherFacultyId: sName === "A" ? facultyMap["MVR"]?._id : null,
          lectureHall: sectionLectureHalls[sName] || "316",
          status: "ACTIVE"
        });
        console.log(`Created Section: CSE-${sName} (V Sem)`);
      }
    }

    // 4. Subjects Catalog
    const subjectsData = [
      { courseCode: "24AI3001", courseTitle: "Artificial Intelligence", credits: 3.0, type: "THEORY", hoursRequired: 3 },
      { courseCode: "24CS5001", courseTitle: "Computer Networks & Internet Protocols", credits: 3.0, type: "THEORY", hoursRequired: 3 },
      { courseCode: "24CS5002", courseTitle: "Automata Theory and Compiler Design", credits: 3.0, type: "THEORY", hoursRequired: 3 },
      { courseCode: "24CS5003", courseTitle: "Introduction To Quantum Technologies And Applications", credits: 3.0, type: "THEORY", hoursRequired: 3 },
      { courseCode: "24EC5003", courseTitle: "Microprocessors & Microcontrollers", credits: 3.0, type: "THEORY", hoursRequired: 3 },
      { courseCode: "24EE5006", courseTitle: "Electrical Safety Practices and Standards", credits: 3.0, type: "THEORY", hoursRequired: 3 },
      { courseCode: "24CS5010", courseTitle: "Artificial Intelligence Lab", credits: 1.5, type: "LAB", hoursRequired: 3 },
      { courseCode: "24CS5011", courseTitle: "Computer Networks & Internet Protocols Lab", credits: 1.5, type: "LAB", hoursRequired: 3 },
      { courseCode: "24CS5012", courseTitle: "Full Stack Development - II", credits: 2.0, type: "LAB", hoursRequired: 3 },
      { courseCode: "24ME5013", courseTitle: "Tinkering Lab", credits: 1.0, type: "LAB", hoursRequired: 2 }
    ];

    for (const sub of subjectsData) {
      let subject = await Subject.findOne({ courseCode: sub.courseCode });
      if (!subject) {
        subject = await Subject.create({
          courseCode: sub.courseCode,
          courseTitle: sub.courseTitle,
          department: "CSE",
          credits: sub.credits,
          type: sub.type,
          hoursRequired: sub.hoursRequired,
          status: "ACTIVE"
        });
        console.log(`Created Subject: ${sub.courseCode} - ${sub.courseTitle}`);
      }
    }

    console.log("Phase 2 master academic seeding finished successfully.");
  } catch (error) {
    console.error("Seeding Phase 2 failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seedPhase2Data();
