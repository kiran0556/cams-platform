const mongoose = require("mongoose");
const Timetable = require("../models/Timetable");
const FacultyAssignment = require("../models/FacultyAssignment");
const Section = require("../models/Section");
const AcademicYear = require("../models/AcademicYear");
const Subject = require("../models/Subject");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const StudentEnrollment = require("../models/StudentEnrollment");
const Notification = require("../models/Notification");
const { parseTimetableDocument, generateTimetableScreenshot } = require("../services/timetableParserService");
const { logAuditEvent } = require("../services/auditService");
const path = require("path");
const fs = require("fs");

/**
 * Ensures STUDENT users can only access timetables for their own enrolled section.
 */
async function canAccessSectionTimetable(req, targetSectionId) {
  if (!req.user) return false;
  if (req.user.role === "HOD" || req.user.role === "FACULTY") return true;
  if (req.user.role === "STUDENT") {
    const stu = await Student.findOne({ userId: req.user._id }).select("_id");
    if (!stu) return false;
    const enrollment = await StudentEnrollment.findOne({
      studentId: stu._id,
      enrollmentStatus: "ACTIVE"
    }).select("sectionId");
    if (!enrollment) return false;
    return String(enrollment.sectionId) === String(targetSectionId);
  }
  return false;
}

/**
 * Detect faculty double-booking, room conflicts, and missing faculty assignments
 */
async function detectTimetableConflicts(timetable) {
  const conflicts = [];
  if (!timetable || !Array.isArray(timetable.grid)) return conflicts;

  const otherPublished = await Timetable.find({
    status: "PUBLISHED",
    sectionId: { $ne: timetable.sectionId?._id || timetable.sectionId }
  }).populate("sectionId", "sectionName semesterNumber");

  for (const cell of timetable.grid) {
    const codeUpper = (cell.subjectCode || "").toUpperCase();
    if (!cell.facultyId && !["SPORTS", "LIBRARY", "MENTOR"].includes(codeUpper)) {
      conflicts.push({
        type: "MISSING_FACULTY",
        dayOfWeek: cell.dayOfWeek,
        periodNumber: cell.periodNumber,
        message: `${cell.dayOfWeek} P${cell.periodNumber} (${cell.subjectCode}): Unmatched faculty '${cell.facultyShortCode}'`
      });
    }

    for (const other of otherPublished) {
      const match = (other.grid || []).find(
        (c) => c.dayOfWeek === cell.dayOfWeek && Number(c.periodNumber) === Number(cell.periodNumber)
      );
      if (!match) continue;

      if (cell.facultyId && match.facultyId && String(cell.facultyId) === String(match.facultyId)) {
        conflicts.push({
          type: "FACULTY_CLASH",
          dayOfWeek: cell.dayOfWeek,
          periodNumber: cell.periodNumber,
          message: `${cell.dayOfWeek} P${cell.periodNumber}: Faculty '${cell.facultyShortCode}' already scheduled in Section ${other.sectionId?.sectionName || ""}`
        });
      }
      if (cell.room && match.room && cell.room.trim() === match.room.trim()) {
        conflicts.push({
          type: "ROOM_CLASH",
          dayOfWeek: cell.dayOfWeek,
          periodNumber: cell.periodNumber,
          message: `${cell.dayOfWeek} P${cell.periodNumber}: Room '${cell.room}' already used by Section ${other.sectionId?.sectionName || ""}`
        });
      }
    }
  }

  return conflicts;
}

/**
 * Upload and parse timetable document (creates DRAFT timetable)
 * Access: HOD
 * Supports selecting Year, Semester, and Section for target timetable,
 * creates section if not already present, and places students into their respected section.
 */
exports.uploadTimetable = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No timetable document provided. Please upload a PDF, Word, or Excel file."
      });
    }

    let {
      sectionId,
      academicYearId,
      currentYear,
      yearNumber,
      semesterNumber,
      sectionName,
      department = "CSE"
    } = req.body;

    // 1. Resolve Academic Year
    let academicYear = null;
    if (academicYearId && mongoose.Types.ObjectId.isValid(academicYearId)) {
      academicYear = await AcademicYear.findById(academicYearId);
    }
    if (!academicYear) {
      academicYear =
        (await AcademicYear.findOne({ isActive: true })) ||
        (await AcademicYear.findOne().sort({ startDate: -1 }));
    }
    if (!academicYear) {
      academicYear = await AcademicYear.create({
        yearLabel: "2026-27",
        startDate: new Date("2026-06-01"),
        endDate: new Date("2027-05-31"),
        isActive: true
      });
    }

    // 2. Resolve Year Number and Roman Current Year
    let resolvedYearNum = Number(yearNumber) || 3;
    let resolvedCurrentYear = (currentYear || "").trim().toUpperCase();
    if (resolvedCurrentYear === "I" || resolvedCurrentYear === "1") resolvedYearNum = 1;
    else if (resolvedCurrentYear === "II" || resolvedCurrentYear === "2") resolvedYearNum = 2;
    else if (resolvedCurrentYear === "III" || resolvedCurrentYear === "3") resolvedYearNum = 3;
    else if (resolvedCurrentYear === "IV" || resolvedCurrentYear === "4") resolvedYearNum = 4;
    else {
      resolvedCurrentYear =
        resolvedYearNum === 1 ? "I" : resolvedYearNum === 2 ? "II" : resolvedYearNum === 3 ? "III" : "IV";
    }

    // 3. Resolve Semester Number (1-8) and Section Name
    const resolvedSemNum = Math.min(8, Math.max(1, Number(semesterNumber) || (resolvedYearNum * 2 - 1)));
    const resolvedSecName = (sectionName || "A").trim().toUpperCase();
    const deptNorm = (department || "CSE").trim().toUpperCase();

    // 4. Resolve Target Section (Find existing or auto-create)
    let section = null;
    if (sectionId && mongoose.Types.ObjectId.isValid(sectionId)) {
      section = await Section.findById(sectionId);
    }
    if (!section) {
      section = await Section.findOne({
        academicYearId: academicYear._id,
        yearNumber: resolvedYearNum,
        semesterNumber: resolvedSemNum,
        sectionName: resolvedSecName
      });
    }
    if (!section) {
      section = await Section.findOne({
        yearNumber: resolvedYearNum,
        semesterNumber: resolvedSemNum,
        sectionName: resolvedSecName
      });
    }
    if (!section) {
      const hallMap = { A: "316", B: "315", C: "314", D: "313", E: "312" };
      const lectureHall = hallMap[resolvedSecName] || `Hall ${resolvedYearNum}0${resolvedSecName}`;
      section = await Section.create({
        academicYearId: academicYear._id,
        department: deptNorm,
        yearNumber: resolvedYearNum,
        semesterNumber: resolvedSemNum,
        sectionName: resolvedSecName,
        sectionCode: `${deptNorm}-${resolvedYearNum}-${resolvedSemNum}-${resolvedSecName}`,
        lectureHall,
        roomNumber: lectureHall,
        capacity: 75
      });
    }

    // 5. Parse timetable document with resolved section._id
    const result = await parseTimetableDocument({
      filePath: req.file.path,
      originalFilename: req.file.originalname,
      fileSize: req.file.size,
      sectionId: section._id,
      academicYearId: academicYear._id,
      userId: req.user._id
    });

    // 6. Place / Enroll matching students exactly in this section
    const matchingStudents = await Student.find({
      $or: [
        { currentYearNumber: resolvedYearNum, semesterNumber: resolvedSemNum, sectionName: resolvedSecName },
        { currentYear: resolvedCurrentYear, semesterNumber: resolvedSemNum, sectionName: resolvedSecName },
        { semesterNumber: resolvedSemNum, sectionName: resolvedSecName }
      ]
    });

    for (const student of matchingStudents) {
      await StudentEnrollment.findOneAndUpdate(
        { studentId: student._id, enrollmentStatus: "ACTIVE" },
        {
          $set: {
            studentId: student._id,
            sectionId: section._id,
            academicYearId: section.academicYearId || academicYear._id,
            enrollmentStatus: "ACTIVE"
          }
        },
        { upsert: true, returnDocument: "after" }
      );
    }

    // Invalidate old cached timetable images for this section so new preview renders
    const cacheDir = path.join(__dirname, "../../uploads/timetables");
    const old1 = path.join(cacheDir, `timetable-image-${section.sectionName}-${section.semesterNumber}.png`);
    const old2 = path.join(cacheDir, `timetable-image-Y${section.yearNumber}-S${section.semesterNumber}-${section.sectionName}.png`);
    [old1, old2].forEach((p) => {
      if (fs.existsSync(p)) {
        try { fs.unlinkSync(p); } catch (e) {}
      }
    });

    await logAuditEvent({
      req,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: "TIMETABLE_UPLOADED",
      targetEntity: "Timetable",
      targetEntityId: result.timetable._id,
      reason: `Uploaded timetable ${req.file.originalname} for Section ${section.sectionName} (v${result.stats.versionNumber})`
    });

    const conflicts = await detectTimetableConflicts(result.timetable);

    res.status(201).json({
      success: true,
      message: `Timetable parsed successfully for Section ${section.sectionName} (Year ${section.yearNumber}, Sem ${section.semesterNumber}) as Version ${result.stats.versionNumber} (DRAFT). ${matchingStudents.length} student(s) placed into this section.`,
      data: result.timetable,
      section,
      stats: result.stats,
      warnings: result.warnings,
      conflicts
    });
  } catch (error) {
    console.error("Timetable upload failed:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to process timetable document."
    });
  }
};

/**
 * Get draft timetable details for review and verification
 * Access: HOD
 */
exports.getDraftTimetable = async (req, res) => {
  try {
    const { id } = req.params;

    const timetable = await Timetable.findById(id)
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber lectureHall")
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("grid.facultyId", "facultyCode name designation collegeEmail")
      .populate("grid.subjectId", "courseCode courseTitle type credits");

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "Timetable not found."
      });
    }

    const totalCells = timetable.grid.length;
    const matchedCells = timetable.grid.filter(c => c.facultyId !== null).length;
    const unmatchedCells = totalCells - matchedCells;
    const conflicts = await detectTimetableConflicts(timetable);

    res.status(200).json({
      success: true,
      data: timetable,
      stats: {
        totalCells,
        matchedCells,
        unmatchedCells,
        status: timetable.status,
        versionNumber: timetable.versionNumber
      },
      conflicts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve draft timetable."
    });
  }
};

/**
 * Update draft timetable (HOD corrections)
 * Access: HOD
 */
exports.updateDraftTimetable = async (req, res) => {
  try {
    const { id } = req.params;
    const { effectiveFrom, instructionClosure, grid } = req.body;

    const timetable = await Timetable.findById(id);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "Timetable not found."
      });
    }

    if (timetable.status !== "DRAFT") {
      return res.status(400).json({
        success: false,
        message: "Only DRAFT timetables can be edited. Published or archived timetables are immutable."
      });
    }

    if (effectiveFrom) timetable.effectiveFrom = new Date(effectiveFrom);
    if (instructionClosure) timetable.instructionClosure = new Date(instructionClosure);

    if (Array.isArray(grid)) {
      // Validate and update grid cells
      timetable.grid = grid.map(cell => ({
        dayOfWeek: cell.dayOfWeek,
        periodNumber: cell.periodNumber,
        subjectCode: cell.subjectCode,
        subjectName: cell.subjectName || "",
        subjectId: cell.subjectId || null,
        facultyShortCode: cell.facultyShortCode,
        facultyId: cell.facultyId || null,
        room: cell.room || "316",
        isLabSession: Boolean(cell.isLabSession),
        labBatch: cell.labBatch || null
      }));
    }

    await timetable.save();

    const updated = await Timetable.findById(id)
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber lectureHall")
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("grid.facultyId", "facultyCode name designation collegeEmail")
      .populate("grid.subjectId", "courseCode courseTitle type credits");

    await logAuditEvent({
      req,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: "TIMETABLE_DRAFT_UPDATED",
      targetEntity: "Timetable",
      targetEntityId: timetable._id,
      reason: `Updated draft timetable v${timetable.versionNumber}`
    });

    res.status(200).json({
      success: true,
      message: "Draft timetable successfully updated.",
      data: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update draft timetable."
    });
  }
};

/**
 * Publish timetable and generate proposed faculty assignments
 * Access: HOD
 */
exports.publishTimetable = async (req, res) => {
  try {
    const { id } = req.params;
    const { autoApproveAssignments = true } = req.body;

    const timetable = await Timetable.findById(id);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "Timetable not found."
      });
    }

    if (timetable.status === "PUBLISHED") {
      return res.status(400).json({
        success: false,
        message: "Timetable is already published."
      });
    }

    // 1. Archive previously published timetable for this section
    const previousPublished = await Timetable.findOne({
      sectionId: timetable.sectionId,
      status: "PUBLISHED"
    });

    if (previousPublished) {
      previousPublished.status = "ARCHIVED";
      await previousPublished.save();
    }

    // 2. Mark this timetable as PUBLISHED
    timetable.status = "PUBLISHED";
    timetable.publishedAt = new Date();
    timetable.publishedBy = req.user._id;
    await timetable.save();

    // 3. Generate FacultyAssignment records for all valid assigned periods
    let createdAssignmentsCount = 0;
    const assignmentStatus = autoApproveAssignments ? "APPROVED" : "PROPOSED";

    for (const cell of timetable.grid) {
      if (cell.facultyId && cell.subjectId) {
        // Upsert assignment for this timetable slot
        const assignment = await FacultyAssignment.findOneAndUpdate(
          {
            timetableId: timetable._id,
            sectionId: timetable.sectionId,
            dayOfWeek: cell.dayOfWeek,
            periodNumber: cell.periodNumber
          },
          {
            timetableId: timetable._id,
            academicYearId: timetable.academicYearId,
            sectionId: timetable.sectionId,
            subjectId: cell.subjectId,
            facultyId: cell.facultyId,
            dayOfWeek: cell.dayOfWeek,
            periodNumber: cell.periodNumber,
            approvalStatus: assignmentStatus,
            approvedBy: autoApproveAssignments ? req.user._id : null,
            approvedAt: autoApproveAssignments ? new Date() : null,
            isManualOverride: false
          },
          { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );

        if (assignment) createdAssignmentsCount++;
      }
    }

    // 4. Place / enroll all matching students in this published section
    const secDoc = await Section.findById(timetable.sectionId);
    if (secDoc) {
      const studentsToSync = await Student.find({
        $or: [
          { currentYearNumber: secDoc.yearNumber, semesterNumber: secDoc.semesterNumber, sectionName: secDoc.sectionName },
          { semesterNumber: secDoc.semesterNumber, sectionName: secDoc.sectionName }
        ]
      });
      for (const st of studentsToSync) {
        await StudentEnrollment.findOneAndUpdate(
          { studentId: st._id, enrollmentStatus: "ACTIVE" },
          {
            $set: {
              studentId: st._id,
              sectionId: secDoc._id,
              academicYearId: secDoc.academicYearId || timetable.academicYearId,
              enrollmentStatus: "ACTIVE"
            }
          },
          { upsert: true }
        );
      }
    }

    await logAuditEvent({
      req,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: "TIMETABLE_PUBLISHED",
      targetEntity: "Timetable",
      targetEntityId: timetable._id,
      reason: `Published timetable v${timetable.versionNumber} with ${createdAssignmentsCount} faculty assignments`
    });

    // Notify enrolled students of the published timetable
    try {
      if (secDoc) {
        const activeEnrolls = await StudentEnrollment.find({
          sectionId: secDoc._id,
          enrollmentStatus: "ACTIVE"
        }).populate("studentId", "userId");
        const notifs = activeEnrolls
          .filter((e) => e.studentId?.userId)
          .map((e) => ({
            recipientUserId: e.studentId.userId,
            recipientRole: "STUDENT",
            title: `Timetable Updated — Section CSE-${secDoc.sectionName}`,
            message: `Official Timetable v${timetable.versionNumber} for Semester ${secDoc.semesterNumber} Section ${secDoc.sectionName} has been published.`,
            category: "ACADEMIC",
            actionUrl: "/timetable"
          }));
        if (notifs.length > 0) await Notification.insertMany(notifs);
      }
    } catch (notifErr) {
      console.warn("Timetable notification skipped:", notifErr.message);
    }

    const populatedTimetable = await Timetable.findById(id)
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber lectureHall")
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("grid.facultyId", "facultyCode name designation collegeEmail")
      .populate("grid.subjectId", "courseCode courseTitle type credits");

    res.status(200).json({
      success: true,
      message: `Timetable Version ${timetable.versionNumber} successfully published! ${createdAssignmentsCount} faculty assignments generated.`,
      data: populatedTimetable,
      assignmentsGenerated: createdAssignmentsCount,
      archivedPreviousVersion: previousPublished ? previousPublished.versionNumber : null
    });
  } catch (error) {
    console.error("Publish timetable error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to publish timetable."
    });
  }
};

/**
 * Get active published timetable for a section
 * Access: HOD, FACULTY, STUDENT
 */
exports.getSectionTimetable = async (req, res) => {
  try {
    const { sectionId } = req.params;

    if (!sectionId || !mongoose.Types.ObjectId.isValid(sectionId)) {
      return res.status(200).json({
        success: true,
        data: null,
        message: "No section selected or invalid section ID."
      });
    }

    const allowed = await canAccessSectionTimetable(req, sectionId);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You can only view your own enrolled section timetable."
      });
    }

    const timetable = await Timetable.findOne({
      sectionId,
      status: "PUBLISHED"
    })
      .sort({ versionNumber: -1 })
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber lectureHall")
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("grid.facultyId", "facultyCode name designation collegeEmail")
      .populate("grid.subjectId", "courseCode courseTitle type credits");

    if (!timetable) {
      return res.status(200).json({
        success: true,
        data: null,
        message: "No published timetable found for this section yet."
      });
    }

    res.status(200).json({
      success: true,
      data: timetable
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve section timetable."
    });
  }
};

/**
 * List all timetables (filters: sectionId, academicYearId, status)
 * Access: HOD, FACULTY
 */
exports.getTimetables = async (req, res) => {
  try {
    const { sectionId, academicYearId, status } = req.query;
    const filter = {};

    if (sectionId) filter.sectionId = sectionId;
    if (academicYearId) filter.academicYearId = academicYearId;
    if (status) filter.status = status;

    const timetables = await Timetable.find(filter)
      .sort({ updatedAt: -1 })
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber")
      .populate("academicYearId", "yearLabel isActive")
      .populate("publishedBy", "email");

    res.status(200).json({
      success: true,
      count: timetables.length,
      data: timetables
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch timetables."
    });
  }
};

/**
 * Get section timetable rendered as high-resolution PNG image
 * Access: HOD, FACULTY, STUDENT
 */
exports.getTimetableImage = async (req, res) => {
  try {
    const { sectionId } = req.params;

    // Resolve section
    let section = null;
    if (mongoose.Types.ObjectId.isValid(sectionId)) {
      section = await Section.findById(sectionId);
    } else {
      section = await Section.findOne({ sectionName: sectionId.toUpperCase() });
    }

    if (!section) {
      return res.status(404).json({ success: false, message: "Section not found." });
    }

    const allowed = await canAccessSectionTimetable(req, section._id);
    if (!allowed) {
      return res.status(403).json({ success: false, message: "Forbidden. Access restricted to your enrolled section." });
    }

    // Find active published timetable
    const timetable = await Timetable.findOne({
      sectionId: section._id,
      status: "PUBLISHED"
    }).sort({ versionNumber: -1 });

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "No published timetable found for this section. Timetable not added."
      });
    }

    // Resolve uploaded PDF source file path safely within backend/uploads/timetables
    const uploadsBase = path.resolve(__dirname, "../../uploads/timetables");
    const rawPdfPath = timetable?.sourceDocument?.filePath;
    const pdfPath = rawPdfPath ? path.resolve(rawPdfPath) : null;

    if (!pdfPath || !pdfPath.startsWith(uploadsBase) || !fs.existsSync(pdfPath)) {
      return res.status(404).json({
        success: false,
        message: "Timetable document file not found for this section. Timetable not added."
      });
    }

    // Determine cache image path
    const cacheDir = uploadsBase;
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

    const safeSecName = String(section.sectionName || "A").replace(/[^A-Z0-9_-]/gi, "");
    const safeSem = Number(section.semesterNumber) || 5;
    const cachePngPath = path.join(
      cacheDir,
      `timetable-image-${safeSecName}-${safeSem}.png`
    );

    // Generate screenshot if not already cached
    await generateTimetableScreenshot(pdfPath, cachePngPath);

    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "private, max-age=3600");
    return res.sendFile(cachePngPath);
  } catch (error) {
    console.error("Timetable image error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to render timetable image."
    });
  }
};

/**
 * Download or stream raw timetable PDF document
 * Access: HOD, FACULTY, STUDENT
 */
exports.getTimetablePdf = async (req, res) => {
  try {
    const { sectionId } = req.params;

    let section = null;
    if (mongoose.Types.ObjectId.isValid(sectionId)) {
      section = await Section.findById(sectionId);
    } else {
      section = await Section.findOne({ sectionName: sectionId.toUpperCase() });
    }

    if (!section) {
      return res.status(404).json({ success: false, message: "Section not found." });
    }

    const allowed = await canAccessSectionTimetable(req, section._id);
    if (!allowed) {
      return res.status(403).json({ success: false, message: "Forbidden. Access restricted to your enrolled section." });
    }

    const timetable = await Timetable.findOne({
      sectionId: section._id,
      status: "PUBLISHED"
    }).sort({ versionNumber: -1 });

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "No published timetable found for this section. Timetable not added."
      });
    }

    const uploadsBase = path.resolve(__dirname, "../../uploads/timetables");
    const rawPdfPath = timetable?.sourceDocument?.filePath;
    const pdfPath = rawPdfPath ? path.resolve(rawPdfPath) : null;

    if (!pdfPath || !pdfPath.startsWith(uploadsBase) || !fs.existsSync(pdfPath)) {
      return res.status(404).json({
        success: false,
        message: "Timetable PDF document not found. Timetable not added."
      });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="Timetable-CSE-${section.sectionName}.pdf"`
    );
    return res.sendFile(pdfPath);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve timetable document."
    });
  }
};