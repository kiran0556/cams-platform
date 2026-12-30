const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { Student, User, StudentEnrollment, Section, AcademicYear, AttendanceEntry, MidMark } = require("../models");
const { logAuditEvent } = require("../services/auditService");
const {
  escapeRegex,
  generateSecurePlaceholderHash,
  createActivationToken
} = require("../utils/securityHelpers");

// GET /api/students
// Filter by sectionId, academicYearId, department, admissionYear, profileStatus, search, page, limit
const getStudents = async (req, res) => {
  try {
    const {
      sectionId,
      academicYearId,
      academicYear,
      startYear,
      passingYear,
      currentYear,
      semesterNumber,
      sectionName,
      department,
      admissionYear,
      profileStatus,
      search,
      page = 1,
      limit = 15
    } = req.query;

    const filter = {};

    // 1. Section filtering (Cleanly separates students by section)
    const cleanSectionName = (sectionName && sectionName !== "ALL") ? sectionName.trim().toUpperCase() : null;
    const cleanSectionId = (sectionId && sectionId !== "ALL") ? sectionId : null;

    if (cleanSectionName) {
      // Find matching sections in sections collection
      const matchingSecs = await Section.find({
        sectionName: cleanSectionName
      }).select("_id");
      const secIds = matchingSecs.map((s) => s._id);

      const enrollments = await StudentEnrollment.find({
        sectionId: { $in: secIds },
        enrollmentStatus: "ACTIVE"
      }).select("studentId");
      const sIdsFromEnroll = enrollments.map((e) => e.studentId);

      // Match either student.sectionName directly or student enrolled in section
      filter.$or = [
        { sectionName: cleanSectionName },
        { _id: { $in: sIdsFromEnroll } }
      ];
    } else if (cleanSectionId) {
      const enrollments = await StudentEnrollment.find({
        sectionId: cleanSectionId,
        enrollmentStatus: "ACTIVE"
      }).select("studentId");
      const sIds = enrollments.map((e) => e.studentId);
      filter._id = { $in: sIds };
    }

    // 2. Academic Year filtering
    if (academicYearId && academicYearId !== "ALL") {
      const enrollments = await StudentEnrollment.find({
        academicYearId,
        enrollmentStatus: "ACTIVE"
      }).select("studentId");
      const ayStudentIds = enrollments.map((e) => e.studentId);
      if (filter._id) {
        filter._id = { $in: filter._id.$in.filter((id) => ayStudentIds.some((ayId) => ayId.toString() === id.toString())) };
      } else {
        filter._id = { $in: ayStudentIds };
      }
    } else if (academicYear && academicYear !== "ALL") {
      const yrNum = parseInt(academicYear, 10);
      const safeAy = escapeRegex(academicYear.trim());
      const ayConditions = [
        { academicYearLabel: { $regex: safeAy, $options: "i" } }
      ];
      if (!isNaN(yrNum) && String(yrNum) === academicYear.trim()) {
        ayConditions.push({ academicYearNumber: yrNum });
      }

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: ayConditions }];
        delete filter.$or;
      } else {
        filter.$or = ayConditions;
      }
    }

    // 3. Batch, Year & Semester filtering
    if (startYear && startYear !== "ALL") filter.startYear = Number(startYear);
    if (passingYear && passingYear !== "ALL") filter.passingYear = Number(passingYear);
    if (currentYear && currentYear !== "ALL") filter.currentYear = currentYear.trim().toUpperCase();
    if (semesterNumber && semesterNumber !== "ALL") filter.semesterNumber = Number(semesterNumber);
    if (department && department !== "ALL") filter.department = department;
    if (admissionYear && admissionYear !== "ALL") filter.admissionYear = Number(admissionYear);
    if (profileStatus && profileStatus !== "ALL") filter.profileStatus = profileStatus;

    // 4. Free-text search
    if (search && search.trim()) {
      const s = escapeRegex(search.trim());
      const searchOr = [
        { rollNumber: { $regex: s, $options: "i" } },
        { name: { $regex: s, $options: "i" } },
        { collegeEmail: { $regex: s, $options: "i" } }
      ];
      if (filter.$and) {
        filter.$and.push({ $or: searchOr });
      } else if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Number(limit) || 15);
    const skip = (pageNum - 1) * limitNum;
    const totalCount = await Student.countDocuments(filter);

    const students = await Student.find(filter)
      .populate("userId", "email isActive mustChangePassword")
      .sort({ rollNumber: 1 })
      .skip(skip)
      .limit(limitNum);

    // Enrich students with their active section enrollment and academic year
    const fetchedIds = students.map((s) => s._id);
    const enrollments = await StudentEnrollment.find({
      studentId: { $in: fetchedIds },
      enrollmentStatus: "ACTIVE"
    })
      .populate("academicYearId", "yearLabel isActive")
      .populate("sectionId", "sectionName sectionCode semesterNumber lectureHall");

    const enrollmentMap = {};
    enrollments.forEach((e) => {
      enrollmentMap[e.studentId.toString()] = e;
    });

    const enrichedStudents = students.map((s) => {
      const sObj = s.toObject();
      sObj.activeEnrollment = enrollmentMap[s._id.toString()] || null;
      return sObj;
    });

    // Compute live per-section counts for the UI tabs
    const sectionCountsAgg = await Student.aggregate([
      { $group: { _id: "$sectionName", count: { $sum: 1 } } }
    ]);
    const sectionCounts = {
      ALL: await Student.countDocuments({}),
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      E: 0
    };
    sectionCountsAgg.forEach((item) => {
      if (item._id && sectionCounts[item._id] !== undefined) {
        sectionCounts[item._id] = item.count;
      }
    });

    return res.status(200).json({
      success: true,
      totalCount,
      sectionCounts,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      data: enrichedStudents
    });
  } catch (error) {
    console.error("Get students error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve students."
    });
  }
};

// GET /api/students/:id
const getStudentById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID format."
      });
    }
    const student = await Student.findById(req.params.id).populate("userId", "email isActive mustChangePassword");
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found."
      });
    }

    // Retrieve active and historical enrollments
    const enrollments = await StudentEnrollment.find({ studentId: student._id })
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("sectionId", "sectionName sectionCode semesterNumber lectureHall")
      .sort({ createdAt: -1 });

    const activeEnrollment = enrollments.find((e) => e.enrollmentStatus === "ACTIVE") || enrollments[0] || null;

    // Retrieve full attendance logs & entries for this student
    const attendanceEntries = await AttendanceEntry.find({ studentId: student._id })
      .populate({
        path: "attendanceSessionId",
        populate: [
          { path: "subjectId", select: "courseCode courseTitle name code type" },
          { path: "facultyId", select: "name facultyCode" },
          { path: "sectionId", select: "sectionName lectureHall" }
        ]
      })
      .sort({ createdAt: -1 });

    const totalSessions = attendanceEntries.length;
    const presentSessions = attendanceEntries.filter((a) => a.status === "PRESENT").length;
    const absentSessions = attendanceEntries.filter((a) => a.status === "ABSENT").length;
    const attendancePercentage = totalSessions > 0
      ? Number(((presentSessions / totalSessions) * 100).toFixed(1))
      : 0;

    // Subject-wise attendance calculation
    const subjectWiseMap = {};
    attendanceEntries.forEach((entry) => {
      const sess = entry.attendanceSessionId;
      if (sess && sess.subjectId) {
        const subId = sess.subjectId._id.toString();
        if (!subjectWiseMap[subId]) {
          subjectWiseMap[subId] = {
            subjectId: subId,
            code: sess.subjectId.courseCode || sess.subjectId.code,
            name: sess.subjectId.courseTitle || sess.subjectId.name,
            type: sess.subjectId.type || "THEORY",
            facultyName: sess.facultyId?.name || "Faculty In-Charge",
            facultyCode: sess.facultyId?.facultyCode || "",
            total: 0,
            present: 0,
            absent: 0
          };
        }
        subjectWiseMap[subId].total += 1;
        if (entry.status === "PRESENT") subjectWiseMap[subId].present += 1;
        else subjectWiseMap[subId].absent += 1;
      }
    });

    const subjectWise = Object.values(subjectWiseMap).map((item) => ({
      ...item,
      percentage: item.total > 0 ? Number(((item.present / item.total) * 100).toFixed(1)) : 0
    }));

    // Retrieve Mid Examination Marks (Students ONLY see PUBLISHED marks!)
    const midMarkFilter = { studentId: student._id };
    if (req.user?.role === "STUDENT") {
      midMarkFilter.publicationStatus = "PUBLISHED";
    }

    const midMarks = await MidMark.find(midMarkFilter)
      .populate("subjectId", "courseCode courseTitle name code type")
      .populate("examinationId", "examName examCode examType maxMarks weightage")
      .populate("academicYearId", "yearLabel")
      .sort({ createdAt: -1 });

    // Format subject-wise attendance
    const formattedSubjectAttendance = subjectWise.map((s) => ({
      subjectName: s.name,
      subjectCode: s.code,
      type: s.type,
      facultyName: s.facultyName,
      totalSessions: s.total,
      attendedSessions: s.present,
      absentSessions: s.absent,
      percentage: s.percentage
    }));

    // Format recent session audit logs
    const formattedAttendanceLogs = attendanceEntries.map((e) => {
      const sess = e.attendanceSessionId;
      return {
        date: sess?.date ? new Date(sess.date).toISOString().split("T")[0] : null,
        periodNumber: sess?.periodNumber || 1,
        timeSlot: sess?.timeSlot || "Morning",
        subjectName: sess?.subjectId?.courseTitle || sess?.subjectId?.name || "Course",
        subjectCode: sess?.subjectId?.courseCode || sess?.subjectId?.code || "CSE",
        facultyName: sess?.facultyId?.name || "Faculty In-Charge",
        status: e.status
      };
    });

    // Format mid examination marks (no fabricated fallback data)
    const formattedMidMarks = midMarks.map((m) => ({
      _id: m._id,
      subjectName: m.subjectId?.courseTitle || m.subjectId?.name || "Course Subject",
      subjectCode: m.subjectId?.courseCode || m.subjectId?.code || "CSE",
      examName: m.examinationId?.examName || "Mid Exam",
      examCode: m.examinationId?.examCode || "",
      maxMarks: m.examinationId?.maxMarks || m.maxMarks || 30,
      assignmentMarks: m.assignmentMarks ?? null,
      descriptiveMarks: m.descriptiveMarks ?? null,
      marksSecured: m.obtainedMarks !== undefined ? m.obtainedMarks : 0,
      isAbsent: Boolean(m.isAbsent),
      publicationStatus: m.publicationStatus
    }));

    const attendanceStats = {
      percentage: attendancePercentage,
      totalSessions,
      attendedSessions: presentSessions,
      absentSessions
    };

    return res.status(200).json({
      success: true,
      data: {
        ...student.toObject(),
        activeEnrollment,
        enrollmentHistory: enrollments,
        attendanceStats,
        subjectAttendance: formattedSubjectAttendance,
        attendanceLogs: formattedAttendanceLogs,
        midMarks: formattedMidMarks,
        attendance: {
          totalSessions: attendanceStats.totalSessions,
          presentSessions: attendanceStats.attendedSessions,
          absentSessions: attendanceStats.absentSessions,
          attendancePercentage: attendanceStats.percentage,
          subjectWise,
          logs: attendanceEntries
        },
        marks: midMarks
      }
    });
  } catch (error) {
    console.error("Get student by ID error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve student details."
    });
  }
};

// GET /api/students/my/profile
// Retrieves authenticated student's full profile, section enrollment, attendance, and mid exam marks
const getMyStudentProfile = async (req, res) => {
  try {
    const userEmail = req.user.email?.toLowerCase();
    const rollFromEmail = userEmail?.split("@")[0]?.toUpperCase();

    const student = await Student.findOne({
      $or: [
        { userId: req.user.id },
        { collegeEmail: userEmail },
        { rollNumber: rollFromEmail }
      ]
    }).populate("userId", "email name isActive");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "No student profile found for this user account."
      });
    }

    req.params.id = student._id;
    return getStudentById(req, res);
  } catch (error) {
    console.error("Get my student profile error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve student profile."
    });
  }
};

// POST /api/students
// Manually registers a student; if student already exists, updates details and section enrollment (duplicate indicated)
const createStudent = async (req, res) => {
  try {
    let {
      rollNumber,
      name,
      gender,
      department = "CSE",
      admissionYear = 2024,
      collegeEmail,
      phone,
      parentPhone,
      dob,
      sectionId,
      academicYearId,
      academicYear,
      academicYearLabel,
      startYear,
      passingYear,
      currentYear = "III",
      semesterNumber = 5,
      roomNumber,
      lectureHall,
      sectionName = "A"
    } = req.body;

    if (!rollNumber || !name || !gender) {
      return res.status(400).json({
        success: false,
        message: "Roll number, student name, and gender are required."
      });
    }

    const rollNorm = rollNumber.trim().toUpperCase();
    let genNorm = (gender || "M").trim().toUpperCase();
    if (genNorm === "MALE") genNorm = "M";
    if (genNorm === "FEMALE") genNorm = "F";
    gender = genNorm;

    let emailNorm = (collegeEmail || "").trim().toLowerCase();
    if (!emailNorm || !emailNorm.includes("@svrec.ac.in") || emailNorm.split("@")[0].length < 3) {
      emailNorm = `${rollNorm.toLowerCase()}@svrec.ac.in`;
    }

    // 1. Validate 4-Year Batch Duration (Difference must be exactly 4 years)
    const sYear = startYear ? Number(startYear) : (admissionYear ? Number(admissionYear) : 2024);
    const pYear = passingYear ? Number(passingYear) : (sYear + 4);
    if (pYear - sYear !== 4) {
      return res.status(400).json({
        success: false,
        message: `Year of passing (${pYear}) must be exactly 4 years after year of started (${sYear}). Difference must be 4 years.`
      });
    }

    // 2. Normalize Current Year (I, II, III, IV) & Semester (1-8)
    let cYear = (currentYear || "").trim().toUpperCase();
    if (!["I", "II", "III", "IV"].includes(cYear)) {
      if (cYear === "1") cYear = "I";
      else if (cYear === "2") cYear = "II";
      else if (cYear === "3") cYear = "III";
      else if (cYear === "4") cYear = "IV";
      else {
        const sem = Number(semesterNumber) || 5;
        cYear = sem <= 2 ? "I" : sem <= 4 ? "II" : sem <= 6 ? "III" : "IV";
      }
    }
    const cYearNum = cYear === "I" ? 1 : cYear === "II" ? 2 : cYear === "III" ? 3 : 4;
    const resolvedSem = Math.min(8, Math.max(1, Number(semesterNumber) || (cYearNum * 2 - 1)));
    const secLetter = (sectionName || "A").trim().toUpperCase();

    // 3. Resolve Academic Year
    let targetYearId = academicYearId;
    const yrNum = academicYear ? parseInt(academicYear, 10) : 2026;
    const yearText = (academicYearLabel || (yrNum ? `${yrNum}-${(yrNum + 1).toString().slice(-2)}` : (academicYear || "2026-27"))).trim();
    if (yearText) {
      let yr = await AcademicYear.findOne({ yearLabel: { $regex: new RegExp(`^${escapeRegex(yearText)}$`, "i") } });
      if (!yr) {
        const startYr = parseInt(yearText.split("-")[0], 10) || 2026;
        yr = await AcademicYear.create({
          yearLabel: yearText,
          startDate: new Date(`${startYr}-06-01`),
          endDate: new Date(`${startYr + 1}-05-31`),
          isActive: true
        });
      }
      targetYearId = yr._id;
    } else if (!targetYearId) {
      const activeYear = await AcademicYear.findOne({ isActive: true });
      targetYearId = activeYear ? activeYear._id : null;
    }

    // 4. Resolve Section & Lecture Hall
    let targetSectionId = sectionId;
    const roomText = (roomNumber || lectureHall || "").trim();

    if (secLetter) {
      let sec = await Section.findOne({
        ...(targetYearId ? { academicYearId: targetYearId } : {}),
        semesterNumber: resolvedSem,
        sectionName: secLetter
      });
      if (!sec && targetYearId) {
        sec = await Section.create({
          academicYearId: targetYearId,
          department: department.trim(),
          yearNumber: cYearNum,
          semesterNumber: resolvedSem,
          sectionName: secLetter,
          sectionCode: `B.Tech-${resolvedSem} Sem-${department.trim()} ${secLetter}/S`,
          lectureHall: roomText || "316",
          status: "ACTIVE"
        });
      }
      if (sec) {
        targetSectionId = sec._id;
      }
    }

    if (!targetSectionId && roomText) {
      let sec = await Section.findOne({
        lectureHall: { $regex: new RegExp(`^${escapeRegex(roomText)}$`, "i") },
        ...(targetYearId ? { academicYearId: targetYearId } : {})
      });
      if (sec) targetSectionId = sec._id;
    }

    if (!targetSectionId) {
      const fallbackSec = await Section.findOne({ status: "ACTIVE" });
      targetSectionId = fallbackSec ? fallbackSec._id : null;
    }

    // Check if student already exists in database
    let existingStudent = await Student.findOne({ rollNumber: rollNorm });

    if (existingStudent) {
      // DUPLICATE HANDLING: Update existing student details
      existingStudent.name = name.trim();
      existingStudent.gender = gender;
      existingStudent.department = department.trim();
      existingStudent.admissionYear = sYear;
      existingStudent.academicYearNumber = yrNum;
      existingStudent.academicYearLabel = yearText;
      existingStudent.startYear = sYear;
      existingStudent.passingYear = pYear;
      existingStudent.currentYear = cYear;
      existingStudent.currentYearNumber = cYearNum;
      existingStudent.semesterNumber = resolvedSem;
      existingStudent.sectionName = secLetter;
      if (collegeEmail) existingStudent.collegeEmail = collegeEmail.trim().toLowerCase();
      if (phone !== undefined) existingStudent.phone = phone?.trim() || null;
      if (parentPhone !== undefined) existingStudent.parentPhone = parentPhone?.trim() || null;
      if (dob) existingStudent.dob = new Date(dob);
      if (req.body.profileStatus) existingStudent.profileStatus = req.body.profileStatus;
      await existingStudent.save();

      // Ensure linked user account exists, is active, and is accessible
      let linkedUser = null;
      if (existingStudent.userId) {
        linkedUser = await User.findById(existingStudent.userId);
      }
      if (!linkedUser) {
        linkedUser = await User.findOne({
          $or: [
            { email: emailNorm },
            { email: `${rollNorm.toLowerCase()}@svrec.ac.in` },
            { profileRef: existingStudent._id }
          ]
        });
      }

      if (!linkedUser) {
        const passwordHash = await generateSecurePlaceholderHash();
        const act = createActivationToken(168);
        linkedUser = await User.create({
          name: name.trim(),
          email: emailNorm,
          passwordHash,
          role: "STUDENT",
          mustChangePassword: true,
          isActive: true,
          profileRef: existingStudent._id,
          profileModel: "Student",
          activationTokenHash: act.hash,
          activationExpiresAt: act.expiresAt
        });
        existingStudent.userId = linkedUser._id;
        await existingStudent.save();
      } else {
        linkedUser.name = name.trim();
        linkedUser.role = "STUDENT";
        linkedUser.isActive = true;
        linkedUser.profileRef = existingStudent._id;
        linkedUser.profileModel = "Student";
        await linkedUser.save();
        if (!existingStudent.userId) {
          existingStudent.userId = linkedUser._id;
          await existingStudent.save();
        }
      }

      // If section details resolved, update/create enrollment
      let enrollment = null;
      if (targetSectionId && targetYearId) {
        enrollment = await StudentEnrollment.findOne({
          studentId: existingStudent._id,
          academicYearId: targetYearId,
          semesterNumber: Number(resolvedSem)
        });

        if (enrollment) {
          enrollment.sectionId = targetSectionId;
          enrollment.enrollmentStatus = "ACTIVE";
          await enrollment.save();
        } else {
          enrollment = await StudentEnrollment.create({
            studentId: existingStudent._id,
            academicYearId: targetYearId,
            sectionId: targetSectionId,
            semesterNumber: Number(resolvedSem),
            rollNumberSnapshot: rollNorm,
            enrollmentStatus: "ACTIVE",
            effectiveDate: new Date()
          });
        }
      }

      await logAuditEvent({
        req,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: "STUDENT_IMPORT_CONFIRMED",
        targetEntity: "students",
        targetEntityId: existingStudent._id,
        afterState: existingStudent.toObject(),
        reason: `Student ${rollNorm} already existed; updated details and section enrollment (duplicate indicated).`
      });

      return res.status(200).json({
        success: true,
        isDuplicate: true,
        message: `Student with roll number '${rollNorm}' already exists. Profile details and section enrollment updated (duplicate indicated).`,
        data: {
          student: existingStudent,
          enrollment,
          isDuplicate: true
        }
      });
    }

    // 1. Create or ensure User exists with secure activation token (no predictable password)
    const passwordHash = await generateSecurePlaceholderHash();
    const act = createActivationToken(168);
    let user = await User.findOne({
      $or: [
        { email: emailNorm },
        { email: `${rollNorm.toLowerCase()}@svrec.ac.in` }
      ]
    });
    let issuedActivationCode = null;
    if (!user) {
      user = await User.create({
        name: name.trim(),
        email: emailNorm,
        passwordHash,
        role: "STUDENT",
        mustChangePassword: true,
        isActive: true,
        profileModel: "Student",
        activationTokenHash: act.hash,
        activationExpiresAt: act.expiresAt
      });
      issuedActivationCode = act.code;
    } else {
      user.name = name.trim();
      user.role = "STUDENT";
      user.isActive = true;
      user.email = emailNorm;
      await user.save();
    }

    // 2. Create Student Profile
    const student = await Student.create({
      userId: user._id,
      rollNumber: rollNorm,
      name: name.trim(),
      gender,
      collegeEmail: emailNorm,
      phone: phone?.trim() || null,
      parentPhone: parentPhone?.trim() || null,
      dob: dob ? new Date(dob) : null,
      admissionYear: sYear,
      academicYearNumber: yrNum,
      academicYearLabel: yearText,
      startYear: sYear,
      passingYear: pYear,
      currentYear: cYear,
      currentYearNumber: cYearNum,
      semesterNumber: resolvedSem,
      sectionName: secLetter,
      department: department.trim(),
      profileStatus: "ACTIVE"
    });

    user.profileRef = student._id;
    await user.save();

    // 3. If section information resolved, enroll student
    let enrollment = null;
    if (targetSectionId && targetYearId) {
      enrollment = await StudentEnrollment.create({
        studentId: student._id,
        academicYearId: targetYearId,
        sectionId: targetSectionId,
        semesterNumber: Number(resolvedSem),
        rollNumberSnapshot: rollNorm,
        enrollmentStatus: "ACTIVE",
        effectiveDate: new Date()
      });
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "STUDENT_CREATED",
      targetEntity: "students",
      targetEntityId: student._id,
      afterState: student.toObject(),
      reason: `Registered new student ${rollNorm} (${name})`
    });

    return res.status(201).json({
      success: true,
      isDuplicate: false,
      message: "Student registered and enrolled successfully.",
      data: {
        student,
        enrollment,
        isDuplicate: false,
        ...(issuedActivationCode ? { activation: { email: emailNorm, activationCode: issuedActivationCode, expiresAt: act.expiresAt } } : {})
      }
    });
  } catch (error) {
    console.error("Create student error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create student record."
    });
  }
};

// PUT / PATCH /api/students/:id
const updateStudent = async (req, res) => {
  try {
    const {
      rollNumber,
      name,
      gender,
      collegeEmail,
      phone,
      parentPhone,
      dob,
      department,
      admissionYear,
      profileStatus,
      sectionId,
      academicYearId,
      semesterNumber
    } = req.body;
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found."
      });
    }

    const beforeState = student.toObject();

    if (rollNumber) {
      const oldRoll = student.rollNumber;
      const newRoll = rollNumber.trim().toUpperCase();
      student.rollNumber = newRoll;
      student.collegeEmail = `${newRoll.toLowerCase()}@svrec.ac.in`;

      // Sync rollNumberSnapshot across enrollments
      await StudentEnrollment.updateMany(
        { studentId: student._id },
        { $set: { rollNumberSnapshot: newRoll } }
      );

      // Sync user email
      if (student.userId) {
        await User.updateOne(
          { _id: student.userId },
          { $set: { email: `${newRoll.toLowerCase()}@svrec.ac.in` } }
        );
      }
    }

    if (name) {
      student.name = name.trim();
      if (student.userId) {
        await User.updateOne({ _id: student.userId }, { $set: { name: name.trim() } });
      }
    }

    if (gender) student.gender = gender;
    if (department) student.department = department.trim();
    if (admissionYear) student.admissionYear = Number(admissionYear);
    if (collegeEmail) student.collegeEmail = collegeEmail.trim().toLowerCase();
    if (phone !== undefined) student.phone = phone ? phone.trim() : null;
    if (parentPhone !== undefined) student.parentPhone = parentPhone ? parentPhone.trim() : null;
    if (dob) student.dob = new Date(dob);

    if (profileStatus) {
      student.profileStatus = profileStatus;
      if (student.userId) {
        if (["ALUMNI", "DETAINED", "TRANSFERRED"].includes(profileStatus)) {
          await User.updateOne({ _id: student.userId }, { $set: { isActive: false } });
        } else {
          await User.updateOne({ _id: student.userId }, { $set: { isActive: true } });
        }
      }
    }

    await student.save();

    // If sectionId or semesterNumber is provided, update or re-enroll student
    if (sectionId) {
      const targetSec = await Section.findById(sectionId);
      const resSem = targetSec?.semesterNumber || semesterNumber || 5;
      const resYear = academicYearId || targetSec?.academicYearId;

      let enroll = await StudentEnrollment.findOne({
        studentId: student._id,
        academicYearId: resYear,
        semesterNumber: Number(resSem)
      });
      if (enroll) {
        enroll.sectionId = sectionId;
        enroll.enrollmentStatus = "ACTIVE";
        await enroll.save();
      } else {
        await StudentEnrollment.create({
          studentId: student._id,
          academicYearId: resYear,
          sectionId,
          semesterNumber: Number(resSem),
          rollNumberSnapshot: student.rollNumber,
          enrollmentStatus: "ACTIVE",
          effectiveDate: new Date()
        });
      }
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "STUDENT_IMPORT_CONFIRMED",
      targetEntity: "students",
      targetEntityId: student._id,
      beforeState,
      afterState: student.toObject(),
      reason: `Updated student details for ${student.rollNumber}`
    });

    return res.status(200).json({
      success: true,
      message: "Student record updated successfully.",
      data: student
    });
  } catch (error) {
    console.error("Update student error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update student."
    });
  }
};

// DELETE /api/students/:id
// Cascade-deletes student, user account, enrollments, attendance entries, and mid marks
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found."
      });
    }

    // 1. Delete linked user account
    if (student.userId) {
      await User.deleteOne({ _id: student.userId });
    }

    // 2. Cascade delete enrollments, attendance entries, marks
    await StudentEnrollment.deleteMany({ studentId: student._id });
    await AttendanceEntry.deleteMany({ studentId: student._id });
    await MidMark.deleteMany({ studentId: student._id });

    // 3. Delete student profile
    await Student.deleteOne({ _id: student._id });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "STUDENT_IMPORT_CONFIRMED",
      targetEntity: "students",
      targetEntityId: student._id,
      beforeState: student.toObject(),
      reason: `Permanently deleted student ${student.rollNumber} (${student.name}) and all academic history.`
    });

    return res.status(200).json({
      success: true,
      message: `Student ${student.rollNumber} (${student.name}) and all associated academic records deleted successfully.`
    });
  } catch (error) {
    console.error("Delete student error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to delete student."
    });
  }
};

// POST /api/students/:id/enroll
const enrollStudent = async (req, res) => {
  try {
    const { academicYearId, sectionId, semesterNumber } = req.body;
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    if (!academicYearId || !sectionId || !semesterNumber) {
      return res.status(400).json({
        success: false,
        message: "Academic year, section, and semester number are required for enrollment."
      });
    }

    const existing = await StudentEnrollment.findOne({
      studentId: student._id,
      academicYearId,
      semesterNumber: Number(semesterNumber)
    });

    if (existing) {
      existing.sectionId = sectionId;
      existing.enrollmentStatus = "ACTIVE";
      await existing.save();

      return res.status(200).json({
        success: true,
        message: "Student enrollment updated to new section.",
        data: existing
      });
    }

    await StudentEnrollment.updateMany(
      { studentId: student._id, enrollmentStatus: "ACTIVE" },
      { $set: { enrollmentStatus: "COMPLETED" } }
    );

    const newEnrollment = await StudentEnrollment.create({
      studentId: student._id,
      academicYearId,
      sectionId,
      semesterNumber: Number(semesterNumber),
      rollNumberSnapshot: student.rollNumber,
      enrollmentStatus: "ACTIVE",
      effectiveDate: new Date()
    });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "STUDENT_IMPORT_CONFIRMED",
      targetEntity: "studentEnrollments",
      targetEntityId: newEnrollment._id,
      afterState: newEnrollment.toObject(),
      reason: `Enrolled student ${student.rollNumber} into section`
    });

    return res.status(201).json({
      success: true,
      message: "Student successfully enrolled in section.",
      data: newEnrollment
    });
  } catch (error) {
    console.error("Enroll student error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to enroll student."
    });
  }
};

// POST /api/students/:id/reset-password
// HOD action: resets student password to their roll number and requires password change on next login
const resetStudentPassword = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID format."
      });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student record not found."
      });
    }

    const rollUpper = student.rollNumber.trim().toUpperCase();
    const passwordHash = await bcrypt.hash(rollUpper, 12);

    let user = null;
    if (student.userId) {
      user = await User.findById(student.userId);
    }
    if (!user) {
      user = await User.findOne({
        $or: [
          { email: student.collegeEmail },
          { email: `${rollUpper.toLowerCase()}@svrec.ac.in` },
          { profileRef: student._id }
        ]
      });
    }

    if (!user) {
      user = await User.create({
        name: student.name,
        email: student.collegeEmail || `${rollUpper.toLowerCase()}@svrec.ac.in`,
        passwordHash,
        role: "STUDENT",
        mustChangePassword: true,
        isActive: true,
        profileRef: student._id,
        profileModel: "Student",
        activationTokenHash: null,
        activationExpiresAt: null
      });
      student.userId = user._id;
      await student.save();
    } else {
      user.passwordHash = passwordHash;
      user.mustChangePassword = true;
      user.isActive = true;
      user.role = "STUDENT";
      user.profileRef = student._id;
      user.profileModel = "Student";
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      user.activationTokenHash = null;
      user.activationExpiresAt = null;
      await user.save();
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "USER_PASSWORD_RESET",
      targetEntity: "users",
      targetEntityId: user._id,
      reason: `HOD reset password for student ${rollUpper} (${student.name}) to roll number.`
    });

    return res.status(200).json({
      success: true,
      message: `Password reset for ${student.name} (${rollUpper}) to their roll number.`,
      data: {
        email: user.email,
        rollNumber: rollUpper,
        defaultPassword: rollUpper
      }
    });
  } catch (error) {
    console.error("Reset student password error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to reset student password."
    });
  }
};

module.exports = {
  getStudents,
  getStudentById,
  getMyStudentProfile,
  createStudent,
  updateStudent,
  deleteStudent,
  enrollStudent,
  resetStudentPassword
};
