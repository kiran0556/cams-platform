const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../../.env") });

const {
  Timetable,
  FacultyAssignment,
  Section,
  AcademicYear,
  Subject,
  Faculty,
  User
} = require("../models");

async function seedAccurateTimetables() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cams");
  console.log("Connected to MongoDB");

  // 1. Ensure all Faculty members exist
  const facultyRoster = [
    { facultyCode: "KR", name: "Mr. Kadiyala Raghavendra", designation: "Assistant Professor", email: "raghavendra.k@svrec.ac.in" },
    { facultyCode: "NMMH", name: "Mr. N.Md. Mohasinul Huq", designation: "Assistant Professor", email: "mohasinul.n@svrec.ac.in" },
    { facultyCode: "SIJ", name: "Mrs. S. Indhuja", designation: "Assistant Professor", email: "indhuja.s@svrec.ac.in" },
    { facultyCode: "KLN", name: "Dr. K. Lakshminarasimha", designation: "Associate Professor", email: "lakshminarasimha.k@svrec.ac.in" },
    { facultyCode: "SML", name: "Mr. S. Maddilety", designation: "Assistant Professor", email: "maddilety.s@svrec.ac.in" },
    { facultyCode: "PNR", name: "Mr. P. Nagarjuna Reddy", designation: "Assistant Professor", email: "nagarjuna.p@svrec.ac.in" },
    { facultyCode: "PSM", name: "Mr. P. Shashidhar Mahadev", designation: "Assistant Professor", email: "shashidhar.p@svrec.ac.in" },
    { facultyCode: "MVR", name: "Mr. Maraboina Venkata Ramana", designation: "Assistant Professor", email: "venkataramana.m@svrec.ac.in" },
    { facultyCode: "MRB", name: "Mr. M. Rajesh Babu", designation: "Assistant Professor", email: "rajeshbabu.m@svrec.ac.in" },
    { facultyCode: "SMD", name: "Mr. S. Mohan Das", designation: "Assistant Professor", email: "mohandas.s@svrec.ac.in" },
    { facultyCode: "KAN", name: "Mr. K. Amarendranath", designation: "Assistant Professor", email: "amarendranath.k@svrec.ac.in" },
    { facultyCode: "VSJ", name: "Mrs. V. Sailaja Kumari", designation: "Assistant Professor", email: "sailajakumari.v@svrec.ac.in" },
    { facultyCode: "KSB", name: "Mrs. K. Shamshad Bhanu", designation: "Assistant Professor", email: "shamshadbhanu.k@svrec.ac.in" },
    { facultyCode: "GRJ", name: "Mrs. Guddeti Raga Jyothi", designation: "Assistant Professor", email: "ragajyothi.g@svrec.ac.in" },
    { facultyCode: "BSS", name: "Mr. B. Sai Sudheer", designation: "Assistant Professor", email: "saisudheer.b@svrec.ac.in" },
    { facultyCode: "TAS", name: "Mrs. T. Anwesha", designation: "Assistant Professor", email: "anwesha.t@svrec.ac.in" },
    { facultyCode: "SMK", name: "Mrs. Shaik Mallika", designation: "Assistant Professor", email: "mallika.s@svrec.ac.in" },
    { facultyCode: "SCM", name: "Mrs. Singam Chennama", designation: "Assistant Professor", email: "chennama.s@svrec.ac.in" },
    { facultyCode: "NF", name: "New Faculty (CSE Dept)", designation: "Assistant Professor", email: "newfaculty@svrec.ac.in" }
  ];

  const facultyMap = new Map();
  for (const fac of facultyRoster) {
    let doc = await Faculty.findOne({
      $or: [{ facultyCode: fac.facultyCode }, { collegeEmail: fac.email }]
    });
    if (!doc) {
      let user = await User.findOne({ email: fac.email });
      if (!user) {
        const passwordHash = await bcrypt.hash("faculty@123", 12);
        user = await User.create({
          name: fac.name,
          email: fac.email,
          passwordHash,
          role: "FACULTY",
          mustChangePassword: true,
          isActive: true,
          profileModel: "Faculty"
        });
      }

      doc = await Faculty.create({
        userId: user._id,
        facultyCode: fac.facultyCode,
        name: fac.name,
        designation: fac.designation,
        collegeEmail: fac.email,
        department: "CSE",
        profileStatus: "ACTIVE"
      });

      user.profileRef = doc._id;
      await user.save();
      console.log(`Created Faculty: ${fac.facultyCode} (${fac.name})`);
    } else {
      doc.name = fac.name;
      await doc.save();
    }
    facultyMap.set(fac.facultyCode, doc);
  }

  // Also support alias SC -> SCM and vice versa
  if (facultyMap.has("SCM") && !facultyMap.has("SC")) facultyMap.set("SC", facultyMap.get("SCM"));
  if (facultyMap.has("SC") && !facultyMap.has("SCM")) facultyMap.set("SCM", facultyMap.get("SC"));

  // 2. Fetch Subjects Map
  const subjects = await Subject.find();
  const subjectMap = new Map();
  subjects.forEach((s) => {
    subjectMap.set(s.courseCode, s);
  });

  // Short acronym helper to courseCode
  const acronymMap = {
    AI: "24AI3001",
    CNIP: "24CS5001",
    ATCD: "24CS5002",
    IQAT: "24CS5003",
    MPMC: "24EC5003",
    ESPS: "24EE5006",
    "AI - LAB": "24CS5010",
    "AI – LAB": "24CS5010",
    "CNIP – LAB": "24CS5011",
    "CNIP - LAB": "24CS5011",
    "FSD – II LAB": "24CS5012",
    "FSD II – LAB": "24CS5012",
    "TINKERING – LAB": "24ME5013",
    "TINKERING - LAB": "24ME5013",
    CRT: "CRT",
    LIBRARY: "LIBRARY",
    SPORTS: "SPORTS",
    MENTOR: "MENTOR"
  };

  // 3. Academic Year & Sections
  const academicYear = await AcademicYear.findOne({ isActive: true }) || await AcademicYear.findOne();
  const sections = await Section.find().sort({ sectionName: 1 });

  // 4. Exact Real Timetable Matrices for Sections A to E
  const realSchedules = {
    A: {
      hall: "316",
      schedule: [
        // MON
        { day: "MON", p: 1, sub: "TINKERING – LAB", fac: "KLN", lab: true },
        { day: "MON", p: 2, sub: "TINKERING – LAB", fac: "KLN", lab: true },
        { day: "MON", p: 3, sub: "AI", fac: "NMMH", lab: false },
        { day: "MON", p: 4, sub: "CNIP", fac: "KR", lab: false },
        { day: "MON", p: 5, sub: "AI - LAB", fac: "NMMH", lab: true },
        { day: "MON", p: 6, sub: "AI - LAB", fac: "NMMH", lab: true },
        { day: "MON", p: 7, sub: "AI - LAB", fac: "NMMH", lab: true },
        // TUE
        { day: "TUE", p: 1, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "TUE", p: 2, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "TUE", p: 3, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "TUE", p: 4, sub: "ESPS", fac: "SML", lab: false },
        { day: "TUE", p: 5, sub: "AI", fac: "NMMH", lab: false },
        { day: "TUE", p: 6, sub: "IQAT", fac: "NF", lab: false },
        { day: "TUE", p: 7, sub: "IQAT", fac: "NF", lab: false },
        // WED
        { day: "WED", p: 1, sub: "ESPS", fac: "SML", lab: false },
        { day: "WED", p: 2, sub: "CNIP", fac: "KR", lab: false },
        { day: "WED", p: 3, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "WED", p: 4, sub: "MPMC", fac: "KLN", lab: false },
        { day: "WED", p: 5, sub: "AI", fac: "NMMH", lab: false },
        { day: "WED", p: 6, sub: "IQAT", fac: "NF", lab: false },
        { day: "WED", p: 7, sub: "IQAT", fac: "NF", lab: false },
        // THU
        { day: "THU", p: 1, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "THU", p: 2, sub: "MPMC", fac: "KLN", lab: false },
        { day: "THU", p: 3, sub: "SPORTS", fac: "", lab: false },
        { day: "THU", p: 4, sub: "SPORTS", fac: "", lab: false },
        { day: "THU", p: 5, sub: "MENTOR", fac: "MVR", lab: false },
        { day: "THU", p: 6, sub: "LIBRARY", fac: "", lab: false },
        { day: "THU", p: 7, sub: "ESPS", fac: "SML", lab: false },
        // FRI
        { day: "FRI", p: 1, sub: "CNIP", fac: "KR", lab: false },
        { day: "FRI", p: 2, sub: "ESPS", fac: "SML", lab: false },
        { day: "FRI", p: 3, sub: "CRT", fac: "PSM", lab: false },
        { day: "FRI", p: 4, sub: "CRT", fac: "PSM", lab: false },
        { day: "FRI", p: 5, sub: "MPMC", fac: "KLN", lab: false },
        { day: "FRI", p: 6, sub: "CNIP", fac: "KR", lab: false },
        { day: "FRI", p: 7, sub: "ATCD", fac: "SIJ", lab: false },
        // SAT
        { day: "SAT", p: 1, sub: "MPMC", fac: "KLN", lab: false },
        { day: "SAT", p: 2, sub: "AI", fac: "NMMH", lab: false },
        { day: "SAT", p: 3, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "SAT", p: 4, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "SAT", p: 5, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "SAT", p: 6, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "SAT", p: 7, sub: "FSD – II LAB", fac: "PNR", lab: true }
      ]
    },
    B: {
      hall: "315",
      schedule: [
        // MON
        { day: "MON", p: 1, sub: "CNIP", fac: "KR", lab: false },
        { day: "MON", p: 2, sub: "AI", fac: "NMMH", lab: false },
        { day: "MON", p: 3, sub: "ESPS", fac: "SML", lab: false },
        { day: "MON", p: 4, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "MON", p: 5, sub: "MPMC", fac: "KLN", lab: false },
        { day: "MON", p: 6, sub: "CRT", fac: "PSM", lab: false },
        { day: "MON", p: 7, sub: "CRT", fac: "PSM", lab: false },
        // TUE
        { day: "TUE", p: 1, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "TUE", p: 2, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "TUE", p: 3, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "TUE", p: 4, sub: "AI", fac: "NMMH", lab: false },
        { day: "TUE", p: 5, sub: "CNIP", fac: "KR", lab: false },
        { day: "TUE", p: 6, sub: "IQAT", fac: "NF", lab: false },
        { day: "TUE", p: 7, sub: "IQAT", fac: "NF", lab: false },
        // WED
        { day: "WED", p: 1, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "WED", p: 2, sub: "AI - LAB", fac: "NMMH", lab: true },
        { day: "WED", p: 3, sub: "AI - LAB", fac: "NMMH", lab: true },
        { day: "WED", p: 4, sub: "AI - LAB", fac: "NMMH", lab: true },
        { day: "WED", p: 5, sub: "ESPS", fac: "SML", lab: false },
        { day: "WED", p: 6, sub: "IQAT", fac: "NF", lab: false },
        { day: "WED", p: 7, sub: "IQAT", fac: "NF", lab: false },
        // THU
        { day: "THU", p: 1, sub: "ESPS", fac: "SML", lab: false },
        { day: "THU", p: 2, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "THU", p: 3, sub: "SPORTS", fac: "", lab: false },
        { day: "THU", p: 4, sub: "MENTOR", fac: "MRB", lab: false },
        { day: "THU", p: 5, sub: "MPMC", fac: "KLN", lab: false },
        { day: "THU", p: 6, sub: "LIBRARY", fac: "", lab: false },
        { day: "THU", p: 7, sub: "LIBRARY", fac: "", lab: false },
        // FRI
        { day: "FRI", p: 1, sub: "TINKERING – LAB", fac: "KLN", lab: true },
        { day: "FRI", p: 2, sub: "TINKERING – LAB", fac: "KLN", lab: true },
        { day: "FRI", p: 3, sub: "AI", fac: "NMMH", lab: false },
        { day: "FRI", p: 4, sub: "CNIP", fac: "KR", lab: false },
        { day: "FRI", p: 5, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "FRI", p: 6, sub: "ESPS", fac: "SML", lab: false },
        { day: "FRI", p: 7, sub: "MPMC", fac: "KLN", lab: false },
        // SAT
        { day: "SAT", p: 1, sub: "AI", fac: "NMMH", lab: false },
        { day: "SAT", p: 2, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "SAT", p: 3, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "SAT", p: 4, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "SAT", p: 5, sub: "MPMC", fac: "KLN", lab: false },
        { day: "SAT", p: 6, sub: "ATCD", fac: "SIJ", lab: false },
        { day: "SAT", p: 7, sub: "CNIP", fac: "KR", lab: false }
      ]
    },
    C: {
      hall: "314",
      schedule: [
        // MON
        { day: "MON", p: 1, sub: "AI", fac: "SMD", lab: false },
        { day: "MON", p: 2, sub: "CNIP", fac: "KR", lab: false },
        { day: "MON", p: 3, sub: "CRT", fac: "PSM", lab: false },
        { day: "MON", p: 4, sub: "ATCD", fac: "KAN", lab: false },
        { day: "MON", p: 5, sub: "MPMC", fac: "KLN", lab: false },
        { day: "MON", p: 6, sub: "ESPS", fac: "SML", lab: false },
        { day: "MON", p: 7, sub: "ESPS", fac: "SML", lab: false },
        // TUE
        { day: "TUE", p: 1, sub: "MPMC", fac: "KLN", lab: false },
        { day: "TUE", p: 2, sub: "ESPS", fac: "SML", lab: false },
        { day: "TUE", p: 3, sub: "ATCD", fac: "KAN", lab: false },
        { day: "TUE", p: 4, sub: "ATCD", fac: "KAN", lab: false },
        { day: "TUE", p: 5, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "TUE", p: 6, sub: "FSD – II LAB", fac: "PNR", lab: true },
        { day: "TUE", p: 7, sub: "FSD – II LAB", fac: "PNR", lab: true },
        // WED
        { day: "WED", p: 1, sub: "CNIP", fac: "KR", lab: false },
        { day: "WED", p: 2, sub: "AI", fac: "SMD", lab: false },
        { day: "WED", p: 3, sub: "IQAT", fac: "NF", lab: false },
        { day: "WED", p: 4, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "WED", p: 5, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "WED", p: 6, sub: "CNIP – LAB", fac: "KR", lab: true },
        { day: "WED", p: 7, sub: "IQAT", fac: "NF", lab: false },
        // THU
        { day: "THU", p: 1, sub: "MPMC", fac: "KLN", lab: false },
        { day: "THU", p: 2, sub: "ATCD", fac: "KAN", lab: false },
        { day: "THU", p: 3, sub: "LIBRARY", fac: "", lab: false },
        { day: "THU", p: 4, sub: "MENTOR", fac: "VSJ", lab: false },
        { day: "THU", p: 5, sub: "MPMC", fac: "KLN", lab: false },
        { day: "THU", p: 6, sub: "SPORTS", fac: "", lab: false },
        { day: "THU", p: 7, sub: "SPORTS", fac: "", lab: false },
        // FRI
        { day: "FRI", p: 1, sub: "AI", fac: "SMD", lab: false },
        { day: "FRI", p: 2, sub: "CNIP", fac: "KR", lab: false },
        { day: "FRI", p: 3, sub: "ATCD", fac: "KAN", lab: false },
        { day: "FRI", p: 4, sub: "MPMC", fac: "KLN", lab: false },
        { day: "FRI", p: 5, sub: "AI – LAB", fac: "SMD", lab: true },
        { day: "FRI", p: 6, sub: "AI – LAB", fac: "SMD", lab: true },
        { day: "FRI", p: 7, sub: "AI – LAB", fac: "SMD", lab: true },
        // SAT
        { day: "SAT", p: 1, sub: "ESPS", fac: "SML", lab: false },
        { day: "SAT", p: 2, sub: "AI", fac: "SMD", lab: false },
        { day: "SAT", p: 3, sub: "TINKERING – LAB", fac: "KLN", lab: true },
        { day: "SAT", p: 4, sub: "TINKERING – LAB", fac: "KLN", lab: true },
        { day: "SAT", p: 5, sub: "CNIP", fac: "KR", lab: false },
        { day: "SAT", p: 6, sub: "IQAT", fac: "NF", lab: false },
        { day: "SAT", p: 7, sub: "IQAT", fac: "NF", lab: false }
      ]
    },
    D: {
      hall: "313",
      schedule: [
        // MON
        { day: "MON", p: 1, sub: "ATCD", fac: "KAN", lab: false },
        { day: "MON", p: 2, sub: "AI", fac: "SMD", lab: false },
        { day: "MON", p: 3, sub: "TINKERING – LAB", fac: "KSB", lab: true },
        { day: "MON", p: 4, sub: "TINKERING – LAB", fac: "KSB", lab: true },
        { day: "MON", p: 5, sub: "ESPS", fac: "SML", lab: false },
        { day: "MON", p: 6, sub: "CNIP", fac: "KSB", lab: false },
        { day: "MON", p: 7, sub: "ATCD", fac: "KAN", lab: false },
        // TUE
        { day: "TUE", p: 1, sub: "CNIP", fac: "KSB", lab: false },
        { day: "TUE", p: 2, sub: "AI – LAB", fac: "SMD", lab: true },
        { day: "TUE", p: 3, sub: "AI – LAB", fac: "SMD", lab: true },
        { day: "TUE", p: 4, sub: "AI – LAB", fac: "SMD", lab: true },
        { day: "TUE", p: 5, sub: "AI", fac: "SMD", lab: false },
        { day: "TUE", p: 6, sub: "ATCD", fac: "KAN", lab: false },
        { day: "TUE", p: 7, sub: "MPMC", fac: "NMMH", lab: false },
        // WED
        { day: "WED", p: 1, sub: "AI", fac: "SMD", lab: false },
        { day: "WED", p: 2, sub: "ESPS", fac: "SML", lab: false },
        { day: "WED", p: 3, sub: "IQAT", fac: "NF", lab: false },
        { day: "WED", p: 4, sub: "CNIP", fac: "KSB", lab: false },
        { day: "WED", p: 5, sub: "ATCD", fac: "KAN", lab: false },
        { day: "WED", p: 6, sub: "MPMC", fac: "NMMH", lab: false },
        { day: "WED", p: 7, sub: "IQAT", fac: "NF", lab: false },
        // THU
        { day: "THU", p: 1, sub: "MPMC", fac: "NMMH", lab: false },
        { day: "THU", p: 2, sub: "LIBRARY", fac: "", lab: false },
        { day: "THU", p: 3, sub: "ESPS", fac: "SML", lab: false },
        { day: "THU", p: 4, sub: "ATCD", fac: "KAN", lab: false },
        { day: "THU", p: 5, sub: "MENTOR", fac: "GRJ", lab: false },
        { day: "THU", p: 6, sub: "SPORTS", fac: "", lab: false },
        { day: "THU", p: 7, sub: "SPORTS", fac: "", lab: false },
        // FRI
        { day: "FRI", p: 1, sub: "CNIP – LAB", fac: "KSB", lab: true },
        { day: "FRI", p: 2, sub: "CNIP – LAB", fac: "KSB", lab: true },
        { day: "FRI", p: 3, sub: "CNIP – LAB", fac: "KSB", lab: true },
        { day: "FRI", p: 4, sub: "MPMC", fac: "NMMH", lab: false },
        { day: "FRI", p: 5, sub: "CNIP", fac: "KSB", lab: false },
        { day: "FRI", p: 6, sub: "CRT", fac: "PSM", lab: false },
        { day: "FRI", p: 7, sub: "CRT", fac: "PSM", lab: false },
        // SAT
        { day: "SAT", p: 1, sub: "FSD II – LAB", fac: "MRB", lab: true },
        { day: "SAT", p: 2, sub: "FSD II – LAB", fac: "MRB", lab: true },
        { day: "SAT", p: 3, sub: "FSD II – LAB", fac: "MRB", lab: true },
        { day: "SAT", p: 4, sub: "ESPS", fac: "SML", lab: false },
        { day: "SAT", p: 5, sub: "AI", fac: "SMD", lab: false },
        { day: "SAT", p: 6, sub: "IQAT", fac: "NF", lab: false },
        { day: "SAT", p: 7, sub: "IQAT", fac: "NF", lab: false }
      ]
    },
    E: {
      hall: "312",
      schedule: [
        // MON
        { day: "MON", p: 1, sub: "ESPS", fac: "BSS", lab: false },
        { day: "MON", p: 2, sub: "CNIP", fac: "KSB", lab: false },
        { day: "MON", p: 3, sub: "IQAT", fac: "NF", lab: false },
        { day: "MON", p: 4, sub: "AI", fac: "SMD", lab: false },
        { day: "MON", p: 5, sub: "ESPS", fac: "BSS", lab: false },
        { day: "MON", p: 6, sub: "MPMC", fac: "TAS", lab: false },
        { day: "MON", p: 7, sub: "MPMC", fac: "TAS", lab: false },
        // TUE
        { day: "TUE", p: 1, sub: "ATCD", fac: "KAN", lab: false },
        { day: "TUE", p: 2, sub: "FSD II – LAB", fac: "MRB", lab: true },
        { day: "TUE", p: 3, sub: "FSD II – LAB", fac: "MRB", lab: true },
        { day: "TUE", p: 4, sub: "FSD II – LAB", fac: "MRB", lab: true },
        { day: "TUE", p: 5, sub: "CNIP – LAB", fac: "KSB", lab: true },
        { day: "TUE", p: 6, sub: "CNIP – LAB", fac: "KSB", lab: true },
        { day: "TUE", p: 7, sub: "CNIP – LAB", fac: "KSB", lab: true },
        // WED
        { day: "WED", p: 1, sub: "TINKERING – LAB", fac: "SMK", lab: true },
        { day: "WED", p: 2, sub: "TINKERING – LAB", fac: "SMK", lab: true },
        { day: "WED", p: 3, sub: "CNIP", fac: "KSB", lab: false },
        { day: "WED", p: 4, sub: "ATCD", fac: "KAN", lab: false },
        { day: "WED", p: 5, sub: "AI", fac: "SMD", lab: false },
        { day: "WED", p: 6, sub: "MPMC", fac: "TAS", lab: false },
        { day: "WED", p: 7, sub: "CNIP", fac: "KSB", lab: false },
        // THU
        { day: "THU", p: 1, sub: "ESPS", fac: "BSS", lab: false },
        { day: "THU", p: 2, sub: "MENTOR", fac: "SCM", lab: false },
        { day: "THU", p: 3, sub: "MPMC", fac: "TAS", lab: false },
        { day: "THU", p: 4, sub: "LIBRARY", fac: "", lab: false },
        { day: "THU", p: 5, sub: "ATCD", fac: "KAN", lab: false },
        { day: "THU", p: 6, sub: "SPORTS", fac: "", lab: false },
        { day: "THU", p: 7, sub: "SPORTS", fac: "", lab: false },
        // FRI
        { day: "FRI", p: 1, sub: "ATCD", fac: "KAN", lab: false },
        { day: "FRI", p: 2, sub: "AI", fac: "SMD", lab: false },
        { day: "FRI", p: 3, sub: "IQAT", fac: "NF", lab: false },
        { day: "FRI", p: 4, sub: "ESPS", fac: "BSS", lab: false },
        { day: "FRI", p: 5, sub: "ATCD", fac: "KAN", lab: false },
        { day: "FRI", p: 6, sub: "CNIP", fac: "KSB", lab: false },
        { day: "FRI", p: 7, sub: "CNIP", fac: "KSB", lab: false },
        // SAT
        { day: "SAT", p: 1, sub: "AI", fac: "SMD", lab: false },
        { day: "SAT", p: 2, sub: "MPMC", fac: "TAS", lab: false },
        { day: "SAT", p: 3, sub: "CRT", fac: "PSM", lab: false },
        { day: "SAT", p: 4, sub: "CRT", fac: "PSM", lab: false },
        { day: "SAT", p: 5, sub: "AI – LAB", fac: "NMMH", lab: true },
        { day: "SAT", p: 6, sub: "AI – LAB", fac: "NMMH", lab: true },
        { day: "SAT", p: 7, sub: "AI – LAB", fac: "NMMH", lab: true }
      ]
    }
  };

  const hodUser = await User.findOne({ role: "HOD" });

  for (const section of sections) {
    const secName = section.sectionName;
    const secData = realSchedules[secName];
    if (!secData) continue;

    console.log(`\nProcessing Section ${secName} (Hall ${secData.hall})...`);

    // Build 42 grid cells
    const gridCells = [];
    for (const item of secData.schedule) {
      const code = acronymMap[item.sub] || item.sub;
      const subjectDoc = subjectMap.get(code);
      const facultyDoc = item.fac ? facultyMap.get(item.fac) : null;
      const facCode = item.fac || (item.sub === "SPORTS" ? "PD" : item.sub === "LIBRARY" ? "LIB" : "GEN");

      gridCells.push({
        dayOfWeek: item.day,
        periodNumber: item.p,
        subjectCode: subjectDoc ? subjectDoc.courseCode : code,
        subjectName: subjectDoc ? subjectDoc.courseTitle : item.sub,
        subjectId: subjectDoc ? subjectDoc._id : null,
        facultyShortCode: facCode,
        facultyId: facultyDoc ? facultyDoc._id : null,
        room: item.lab ? `${secData.hall} (Lab)` : secData.hall,
        isLabSession: Boolean(item.lab)
      });
    }

    // Delete old timetables for this section to ensure clean version 1
    await Timetable.deleteMany({ sectionId: section._id });

    // Create new published Timetable with Version 1
    const timetable = await Timetable.create({
      academicYearId: academicYear._id,
      sectionId: section._id,
      versionNumber: 1,
      status: "PUBLISHED",
      effectiveFrom: new Date("2026-06-29"),
      lectureHall: secData.hall,
      grid: gridCells,
      publishedAt: new Date(),
      publishedBy: hodUser ? hodUser._id : null,
      sourceDocument: {
        fileName: secName === "A" ? "3-1 timetable- CSE A.pdf" : `3-1 timetable CSE- ${secName}.pdf`,
        filePath: path.join("F:/SVREC/reference data", secName === "A" ? "3-1 timetable- CSE A.pdf" : `3-1 timetable CSE- ${secName}.pdf`),
        uploadedAt: new Date(),
        mimeType: "application/pdf"
      }
    });

    console.log(`Created PUBLISHED Timetable v1 for Section ${secName} with ${gridCells.length} cells.`);

    // Clear old faculty assignments for this section
    await FacultyAssignment.deleteMany({ sectionId: section._id });

    // Generate accurate FacultyAssignments
    const assignmentsToInsert = [];
    for (const cell of gridCells) {
      if (cell.facultyId && cell.subjectId) {
        assignmentsToInsert.push({
          academicYearId: academicYear._id,
          timetableId: timetable._id,
          sectionId: section._id,
          facultyId: cell.facultyId,
          subjectId: cell.subjectId,
          dayOfWeek: cell.dayOfWeek,
          periodNumber: cell.periodNumber,
          room: cell.room,
          isLabSession: cell.isLabSession,
          approvalStatus: "APPROVED",
          assignedAt: new Date()
        });
      }
    }

    if (assignmentsToInsert.length > 0) {
      await FacultyAssignment.insertMany(assignmentsToInsert);
      console.log(`Generated ${assignmentsToInsert.length} approved Faculty Assignments for Section ${secName}.`);
    }
  }

  console.log("\n========================================================");
  console.log("ALL 5 SECTIONS REAL TIMETABLE DATA SYNCHRONIZED 100%!");
  console.log("========================================================");
  await mongoose.disconnect();
}

seedAccurateTimetables().catch((err) => {
  console.error("Error seeding accurate timetables:", err);
  process.exit(1);
});
