const mongoose = require("mongoose");
const {
  Examination,
  MidMark,
  StudentEnrollment,
  Student,
  Subject,
  Section,
  AcademicYear,
  Notification,
  FacultyAssignment
} = require("../models");
const { logAuditEvent } = require("../services/auditService");

/**
 * GET /api/marks/examinations
 * List all active examinations (filterable by academicYearId and semesterNumber)
 */
const getExaminations = async (req, res) => {
  try {
    const { academicYearId, semesterNumber } = req.query;
    const filter = {};

    if (academicYearId) filter.academicYearId = academicYearId;
    if (semesterNumber) filter.semesterNumber = Number(semesterNumber);

    let examinations = await Examination.find(filter)
      .populate("academicYearId", "yearLabel isActive")
      .sort({ semesterNumber: 1, createdAt: 1 });

    // Auto-seed default Mid-I and Mid-II if none exist for active academic year
    if (examinations.length === 0) {
      let activeYear = null;
      if (academicYearId) {
        activeYear = await AcademicYear.findById(academicYearId);
      } else {
        activeYear = await AcademicYear.findOne({ isActive: true });
      }

      if (activeYear) {
        const defaultExams = [
          {
            academicYearId: activeYear._id,
            semesterNumber: 5,
            examName: "Mid Examination - I",
            examCode: "MID1",
            maxMarks: 30,
            isPublished: true,
            publishedAt: new Date()
          },
          {
            academicYearId: activeYear._id,
            semesterNumber: 5,
            examName: "Mid Examination - II",
            examCode: "MID2",
            maxMarks: 30,
            isPublished: false
          }
        ];

        for (const item of defaultExams) {
          await Examination.findOneAndUpdate(
            { academicYearId: item.academicYearId, semesterNumber: item.semesterNumber, examCode: item.examCode },
            { $setOnInsert: item },
            { upsert: true, returnDocument: "after" }
          );
        }

        examinations = await Examination.find(filter)
          .populate("academicYearId", "yearLabel isActive")
          .sort({ semesterNumber: 1, createdAt: 1 });
      }
    }

    return res.status(200).json({
      success: true,
      data: examinations
    });
  } catch (error) {
    console.error("Get examinations error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve examinations list."
    });
  }
};

/**
 * POST /api/marks/examinations
 * Create a new examination cycle (HOD only)
 */
const createExamination = async (req, res) => {
  try {
    const { academicYearId, semesterNumber, examName, examCode, maxMarks = 30 } = req.body;

    if (!academicYearId || !semesterNumber || !examName || !examCode) {
      return res.status(400).json({
        success: false,
        message: "Academic year, semester number, exam name, and exam code are required."
      });
    }

    const existing = await Examination.findOne({
      academicYearId,
      semesterNumber: Number(semesterNumber),
      examCode: examCode.trim().toUpperCase()
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Examination cycle '${examCode}' already exists for this semester.`
      });
    }

    const examination = await Examination.create({
      academicYearId,
      semesterNumber: Number(semesterNumber),
      examName: examName.trim(),
      examCode: examCode.trim().toUpperCase(),
      maxMarks: Number(maxMarks)
    });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "EXAM_CYCLE_CREATED",
      targetEntity: "examinations",
      targetEntityId: examination._id,
      afterState: examination.toObject()
    });

    return res.status(201).json({
      success: true,
      message: "Examination cycle created successfully.",
      data: examination
    });
  } catch (error) {
    console.error("Create examination error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create examination cycle."
    });
  }
};

/**
 * GET /api/marks/roster
 * Fetch student roster for a section with entered marks for given subject and examination
 */
const getMarksRoster = async (req, res) => {
  try {
    const { sectionId, subjectId, examinationId } = req.query;

    if (!subjectId || !examinationId) {
      return res.status(400).json({
        success: false,
        message: "Subject ID and examination ID are required."
      });
    }

    const isAllSections = !sectionId || sectionId === "ALL";

    const [section, subject, examination] = await Promise.all([
      isAllSections ? null : Section.findById(sectionId).populate("academicYearId", "yearLabel"),
      Subject.findById(subjectId),
      Examination.findById(examinationId)
    ]);

    if (!subject || !examination) {
      return res.status(404).json({
        success: false,
        message: "Selected subject or examination does not exist."
      });
    }

    // 1. Get all active enrolled students in this section (or all sections if ALL)
    const enrollFilter = { enrollmentStatus: "ACTIVE" };
    if (!isAllSections) enrollFilter.sectionId = sectionId;

    const enrollments = await StudentEnrollment.find(enrollFilter)
      .populate("studentId", "rollNumber name gender collegeEmail sectionName")
      .populate("sectionId", "sectionName lectureHall semesterNumber")
      .sort({ rollNumberSnapshot: 1 });

    // 2. Get all existing MidMark records for this (sectionId, subjectId, examinationId)
    const marksFilter = { subjectId, examinationId };
    if (!isAllSections) marksFilter.sectionId = sectionId;

    const existingMarks = await MidMark.find(marksFilter);

    const marksMap = new Map();
    existingMarks.forEach((m) => {
      marksMap.set(m.studentId.toString(), m);
    });

    // 3. Assemble roster items
    let enteredCount = 0;
    let absentCount = 0;
    let totalScore = 0;
    let highestScore = 0;
    let passCount = 0;
    let isSectionPublished = existingMarks.length > 0 && existingMarks.every(m => m.publicationStatus === "PUBLISHED");

    const roster = enrollments.map((enr) => {
      const student = enr.studentId;
      if (!student) return null;

      const markDoc = marksMap.get(student._id.toString());
      const hasMark = markDoc !== undefined && markDoc !== null;
      const obtained = hasMark ? markDoc.obtainedMarks : null;
      const isAbsent = hasMark ? markDoc.isAbsent : false;

      if (hasMark) {
        enteredCount++;
        if (isAbsent) {
          absentCount++;
        } else if (obtained !== null) {
          totalScore += obtained;
          if (obtained > highestScore) highestScore = obtained;
          if (obtained >= (examination.maxMarks * 0.4)) passCount++;
        }
      }

      return {
        studentId: student._id,
        rollNumber: student.rollNumber || enr.rollNumberSnapshot,
        name: student.name,
        gender: student.gender,
        sectionName: enr.sectionId?.sectionName || student.sectionName || "A",
        midMarkId: markDoc?._id || null,
        assignmentMarks: hasMark ? (markDoc.assignmentMarks ?? null) : null,
        descriptiveMarks: hasMark ? (markDoc.descriptiveMarks ?? null) : null,
        obtainedMarks: obtained,
        maxMarks: examination.maxMarks,
        isAbsent,
        publicationStatus: markDoc?.publicationStatus || "DRAFT"
      };
    }).filter(Boolean);

    // Calculate analytics
    const evaluatedCount = enteredCount - absentCount;
    const averageScore = evaluatedCount > 0 ? (totalScore / evaluatedCount).toFixed(1) : 0;
    const passPercentage = evaluatedCount > 0 ? ((passCount / evaluatedCount) * 100).toFixed(1) : 0;

    return res.status(200).json({
      success: true,
      data: {
        section: isAllSections
          ? {
              _id: "ALL",
              name: "All Sections",
              lectureHall: "All Lecture Halls",
              semesterNumber: examination.semesterNumber || 5,
              academicYearLabel: examination.academicYearId?.yearLabel || "2026-27"
            }
          : {
              _id: section._id,
              name: section.sectionName,
              lectureHall: section.lectureHall,
              semesterNumber: section.semesterNumber,
              academicYearLabel: section.academicYearId?.yearLabel
            },
        subject: {
          _id: subject._id,
          code: subject.courseCode || subject.code,
          name: subject.courseTitle || subject.name,
          department: subject.department
        },
        examination: {
          _id: examination._id,
          name: examination.examName,
          code: examination.examCode,
          maxMarks: examination.maxMarks,
          isPublished: examination.isPublished
        },
        roster,
        summary: {
          totalStudents: roster.length,
          enteredCount,
          absentCount,
          highestScore,
          averageScore: Number(averageScore),
          passCount,
          passPercentage: Number(passPercentage),
          isSectionPublished
        }
      }
    });
  } catch (error) {
    console.error("Get marks roster error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load examination marks roster."
    });
  }
};

/**
 * POST /api/marks/batch
 * Save / Update marks for an entire section's students
 */
const saveBatchMarks = async (req, res) => {
  try {
    const {
      sectionId,
      subjectId,
      examinationId,
      academicYearId,
      marksList,
      autoPublish = false
    } = req.body;

    if (!sectionId || !subjectId || !examinationId || !Array.isArray(marksList)) {
      return res.status(400).json({
        success: false,
        message: "Section, subject, examination, and marks list are required."
      });
    }

    const examination = await Examination.findById(examinationId);
    if (!examination) {
      return res.status(404).json({
        success: false,
        message: "Examination not found."
      });
    }

    let resolvedYearId = academicYearId;
    let defaultSectionId = null;
    let sectionLabel = "All Sections";
    if (sectionId && sectionId !== "ALL") {
      const section = await Section.findById(sectionId);
      if (!section) {
        return res.status(404).json({
          success: false,
          message: "Section not found."
        });
      }
      resolvedYearId = resolvedYearId || section.academicYearId;
      defaultSectionId = section._id;
      sectionLabel = `CSE-${section.sectionName}`;
    }

    const maxMarks = examination.maxMarks || 30;
    let savedCount = 0;

    for (const item of marksList) {
      const { studentId, obtainedMarks, assignmentMarks, descriptiveMarks, isAbsent } = item;
      if (!studentId || !mongoose.Types.ObjectId.isValid(studentId)) continue;

      let studentSecId = defaultSectionId;
      if (!studentSecId) {
        const enrollment = await StudentEnrollment.findOne({
          studentId,
          enrollmentStatus: "ACTIVE"
        })
          .sort({ updatedAt: -1 })
          .select("sectionId");
        studentSecId = enrollment?.sectionId || null;
      }

      if (!studentSecId || !mongoose.Types.ObjectId.isValid(studentSecId)) {
        continue;
      }

      const hasComponents =
        (assignmentMarks !== undefined && assignmentMarks !== null && assignmentMarks !== "") ||
        (descriptiveMarks !== undefined && descriptiveMarks !== null && descriptiveMarks !== "");

      const assignVal =
        isAbsent
          ? 0
          : hasComponents
            ? Math.max(0, Number(assignmentMarks) || 0)
            : null;
      const descVal =
        isAbsent
          ? 0
          : hasComponents
            ? Math.max(0, Number(descriptiveMarks) || 0)
            : null;

      const rawTotal = hasComponents ? (assignVal || 0) + (descVal || 0) : Number(obtainedMarks) || 0;
      const markVal = isAbsent ? 0 : Math.min(maxMarks, Math.max(0, rawTotal));

      const existing = await MidMark.findOne({
        studentId,
        subjectId,
        examinationId
      });

      if (existing) {
        // Track revision history if marks altered
        if (existing.obtainedMarks !== markVal || existing.isAbsent !== Boolean(isAbsent)) {
          existing.history.push({
            previousMarks: existing.obtainedMarks,
            modifiedBy: req.user.id,
            timestamp: new Date(),
            reason: `Updated by ${req.user.role} (${req.user.name})`
          });
        }
        existing.obtainedMarks = markVal;
        if (hasComponents || isAbsent) {
          existing.assignmentMarks = assignVal;
          existing.descriptiveMarks = descVal;
        }
        existing.isAbsent = Boolean(isAbsent);
        existing.maxMarks = maxMarks;
        existing.uploadedBy = req.user.id;
        if (autoPublish) existing.publicationStatus = "PUBLISHED";
        await existing.save();
      } else {
        await MidMark.create({
          studentId,
          academicYearId: resolvedYearId,
          sectionId: studentSecId,
          subjectId,
          examinationId,
          maxMarks,
          assignmentMarks: assignVal,
          descriptiveMarks: descVal,
          obtainedMarks: markVal,
          isAbsent: Boolean(isAbsent),
          uploadedBy: req.user.id,
          publicationStatus: autoPublish ? "PUBLISHED" : "DRAFT"
        });
      }
      savedCount++;
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "MARKS_ENTERED",
      targetEntity: "midMarks",
      targetEntityId: examination._id,
      reason: `Entered/Updated marks for ${savedCount} students in ${sectionLabel}`
    });

    return res.status(200).json({
      success: true,
      message: `Successfully saved marks for ${savedCount} students.`,
      savedCount
    });
  } catch (error) {
    console.error("Save batch marks error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to save examination marks."
    });
  }
};

/**
 * POST /api/marks/publish
 * Publish marks for a section/subject/examination (HOD only)
 */
const publishSectionMarks = async (req, res) => {
  try {
    const { sectionId, subjectId, examinationId } = req.body;

    if (!sectionId || !subjectId || !examinationId) {
      return res.status(400).json({
        success: false,
        message: "Section ID, subject ID, and examination ID are required to publish."
      });
    }

    const publishFilter = { subjectId, examinationId };
    if (sectionId && sectionId !== "ALL") {
      publishFilter.sectionId = sectionId;
    }

    const result = await MidMark.updateMany(
      publishFilter,
      { $set: { publicationStatus: "PUBLISHED" } }
    );

    // Notify enrolled students whose marks were published
    try {
      const publishedMarks = await MidMark.find(publishFilter)
        .populate("studentId", "userId")
        .populate("subjectId", "courseCode courseTitle")
        .populate("examinationId", "examName");
      const notifs = [];
      const seenUsers = new Set();
      for (const m of publishedMarks) {
        const uid = m.studentId?.userId?.toString();
        if (uid && !seenUsers.has(uid)) {
          seenUsers.add(uid);
          notifs.push({
            recipientUserId: uid,
            recipientRole: "STUDENT",
            title: `${m.examinationId?.examName || "Internal"} Marks Published`,
            message: `Marks for ${m.subjectId?.courseCode || ""} ${m.subjectId?.courseTitle || "your subject"} have been officially published.`,
            category: "EXAMINATION",
            actionUrl: "/marks"
          });
        }
      }
      if (notifs.length > 0) await Notification.insertMany(notifs);
    } catch (notifErr) {
      console.warn("Marks notification skipped:", notifErr.message);
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "MARKS_PUBLISHED",
      targetEntity: "midMarks",
      targetEntityId: examinationId,
      reason: `Published internal examination marks for section ${sectionId}`
    });

    return res.status(200).json({
      success: true,
      message: `Successfully published marks for ${result.modifiedCount} students. Marks are now officially accessible in student portals.`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error("Publish section marks error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to publish examination marks."
    });
  }
};

/**
 * GET /api/marks/combined-roster
 * Fetch student roster for a section + subject with both Mid 1 and Mid 2 marks
 * (including Assignment & Descriptive components) and auto-calculated average.
 */
const getCombinedMarksRoster = async (req, res) => {
  try {
    const { sectionId, subjectId } = req.query;
    if (!sectionId || !subjectId) {
      return res.status(400).json({
        success: false,
        message: "Section ID and Subject ID are required."
      });
    }
    if (!mongoose.Types.ObjectId.isValid(sectionId) || !mongoose.Types.ObjectId.isValid(subjectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID or Subject ID."
      });
    }

    const [section, subject] = await Promise.all([
      Section.findById(sectionId).populate("academicYearId", "yearLabel isActive"),
      Subject.findById(subjectId)
    ]);

    if (!section || !subject) {
      return res.status(404).json({
        success: false,
        message: "Section or subject not found."
      });
    }

    const activeYearId =
      section.academicYearId?._id ||
      (await AcademicYear.findOne({ isActive: true }))?._id;
    const semesterNumber = section.semesterNumber || 5;

    const ensureExam = async (examCode, examName) => {
      let exam = await Examination.findOne({
        academicYearId: activeYearId,
        semesterNumber,
        examCode
      });
      if (!exam) {
        exam = await Examination.findOne({
          academicYearId: activeYearId,
          examCode
        });
      }
      if (!exam && activeYearId) {
        exam = await Examination.findOneAndUpdate(
          { academicYearId: activeYearId, semesterNumber, examCode },
          {
            $setOnInsert: {
              academicYearId: activeYearId,
              semesterNumber,
              examName,
              examCode,
              maxMarks: 30,
              isPublished: false
            }
          },
          { upsert: true, returnDocument: "after" }
        );
      }
      return exam;
    };

    const [mid1Exam, mid2Exam] = await Promise.all([
      ensureExam("MID1", "Mid Examination - I"),
      ensureExam("MID2", "Mid Examination - II")
    ]);

    const enrollments = await StudentEnrollment.find({
      sectionId,
      enrollmentStatus: "ACTIVE"
    })
      .populate("studentId", "rollNumber name gender collegeEmail sectionName")
      .sort({ rollNumberSnapshot: 1 });

    const examIds = [mid1Exam?._id, mid2Exam?._id].filter(Boolean);
    const marksDocs = await MidMark.find({
      sectionId,
      subjectId,
      examinationId: { $in: examIds }
    });

    const mid1Map = new Map();
    const mid2Map = new Map();
    for (const m of marksDocs) {
      const sid = m.studentId.toString();
      if (mid1Exam && m.examinationId.toString() === mid1Exam._id.toString()) {
        mid1Map.set(sid, m);
      } else if (mid2Exam && m.examinationId.toString() === mid2Exam._id.toString()) {
        mid2Map.set(sid, m);
      }
    }

    const maxMarks = 30;
    let marksAssigned = 0;
    let avgSum = 0;
    let avgCount = 0;

    const roster = enrollments
      .map((enr) => {
        const student = enr.studentId;
        if (!student) return null;
        const sid = student._id.toString();
        const m1 = mid1Map.get(sid) || null;
        const m2 = mid2Map.get(sid) || null;

        const hasAny = Boolean(m1 || m2);
        if (hasAny) marksAssigned++;

        const m1Total = m1 ? Number(m1.obtainedMarks || 0) : null;
        const m2Total = m2 ? Number(m2.obtainedMarks || 0) : null;

        let combinedTotal = null;
        if (hasAny) {
          const v1 = m1Total ?? 0;
          const v2 = m2Total ?? 0;
          const maxMid = Math.max(v1, v2);
          const minMid = Math.min(v1, v2);
          combinedTotal = Number((maxMid * 0.8 + minMid * 0.2).toFixed(2));
          avgSum += combinedTotal;
          avgCount++;
        }

        return {
          studentId: student._id,
          rollNumber: student.rollNumber || enr.rollNumberSnapshot,
          name: student.name,
          maxMarks,
          mid1: {
            entered: Boolean(m1),
            assignmentMarks: m1 ? (m1.assignmentMarks ?? null) : null,
            descriptiveMarks: m1 ? (m1.descriptiveMarks ?? null) : null,
            totalMarks: m1Total,
            isAbsent: Boolean(m1?.isAbsent),
            publicationStatus: m1?.publicationStatus || "DRAFT"
          },
          mid2: {
            entered: Boolean(m2),
            assignmentMarks: m2 ? (m2.assignmentMarks ?? null) : null,
            descriptiveMarks: m2 ? (m2.descriptiveMarks ?? null) : null,
            totalMarks: m2Total,
            isAbsent: Boolean(m2?.isAbsent),
            publicationStatus: m2?.publicationStatus || "DRAFT"
          },
          total: combinedTotal
        };
      })
      .filter(Boolean);

    roster.sort((a, b) => String(a.rollNumber).localeCompare(String(b.rollNumber)));

    const totalStudents = roster.length;
    const marksNotAssigned = Math.max(0, totalStudents - marksAssigned);
    const sectionAverage = avgCount > 0 ? Number((avgSum / avgCount).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      data: {
        section: {
          _id: section._id,
          name: section.sectionName,
          semesterNumber,
          academicYearId: activeYearId
        },
        subject: {
          _id: subject._id,
          code: subject.courseCode || subject.code,
          name: subject.courseTitle || subject.name
        },
        mid1ExamId: mid1Exam?._id || null,
        mid2ExamId: mid2Exam?._id || null,
        maxMarks,
        summary: {
          totalStudents,
          marksAssigned,
          marksNotAssigned,
          sectionAverage
        },
        roster
      }
    });
  } catch (error) {
    console.error("Get combined marks roster error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load combined mid marks roster."
    });
  }
};

/**
 * GET /api/marks/section-subjects
 * Returns distinct subjects assigned to the selected section (via FacultyAssignment),
 * falling back to all subjects if the section has no assignments yet.
 */
const getSectionSubjects = async (req, res) => {
  try {
    const { sectionId } = req.query;
    if (!sectionId || !mongoose.Types.ObjectId.isValid(sectionId)) {
      const all = await Subject.find({}).sort({ courseCode: 1 }).select("courseCode courseTitle type credits");
      return res.status(200).json({
        success: true,
        data: all.map((s) => ({
          subjectId: s._id,
          courseCode: s.courseCode || s.code,
          courseTitle: s.courseTitle || s.name,
          type: s.type
        }))
      });
    }

    const assignments = await FacultyAssignment.find({
      sectionId,
      approvalStatus: { $ne: "REJECTED" }
    }).populate("subjectId", "courseCode courseTitle type credits");

    const seen = new Set();
    const list = [];
    for (const a of assignments) {
      if (!a.subjectId) continue;
      const id = a.subjectId._id.toString();
      if (seen.has(id)) continue;
      seen.add(id);
      list.push({
        subjectId: a.subjectId._id,
        courseCode: a.subjectId.courseCode || a.subjectId.code,
        courseTitle: a.subjectId.courseTitle || a.subjectId.name,
        type: a.subjectId.type
      });
    }

    list.sort((a, b) => String(a.courseCode || "").localeCompare(String(b.courseCode || "")));

    if (list.length === 0) {
      const all = await Subject.find({}).sort({ courseCode: 1 }).select("courseCode courseTitle type credits");
      return res.status(200).json({
        success: true,
        data: all.map((s) => ({
          subjectId: s._id,
          courseCode: s.courseCode || s.code,
          courseTitle: s.courseTitle || s.name,
          type: s.type
        }))
      });
    }

    return res.status(200).json({
      success: true,
      data: list
    });
  } catch (error) {
    console.error("Get section subjects error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to load subjects for selected section."
    });
  }
};

module.exports = {
  getExaminations,
  createExamination,
  getMarksRoster,
  getCombinedMarksRoster,
  getSectionSubjects,
  saveBatchMarks,
  publishSectionMarks
};
