const mongoose = require("mongoose");
const {
  Section,
  AcademicYear,
  Faculty,
  StudentEnrollment,
  Student,
  User,
  Timetable,
  FacultyAssignment,
  AttendanceSession,
  AttendanceEntry,
  MidMark,
  ImportJob
} = require("../models");
const { logAuditEvent } = require("../services/auditService");

// GET /api/sections
// Query params: academicYearId, department, semesterNumber, yearNumber, status
const getSections = async (req, res) => {
  try {
    const filter = {};
    if (req.query.academicYearId && req.query.academicYearId !== "ALL") {
      filter.academicYearId = req.query.academicYearId;
    }
    if (req.query.department) filter.department = req.query.department;
    if (req.query.semesterNumber) filter.semesterNumber = Number(req.query.semesterNumber);
    if (req.query.yearNumber) filter.yearNumber = Number(req.query.yearNumber);
    if (req.query.status) filter.status = req.query.status;

    const sections = await Section.find(filter)
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("classTeacherFacultyId", "name facultyCode designation collegeEmail phone")
      .sort({ semesterNumber: 1, sectionName: 1 });

    return res.status(200).json({
      success: true,
      data: sections
    });
  } catch (error) {
    console.error("Get sections error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sections."
    });
  }
};

// GET /api/sections/:id
const getSectionById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid section ID format."
      });
    }
    const section = await Section.findById(req.params.id)
      .populate("academicYearId", "yearLabel isActive startDate endDate")
      .populate("classTeacherFacultyId", "name facultyCode designation collegeEmail phone");

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: section
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve section details."
    });
  }
};

// POST /api/sections
const createSection = async (req, res) => {
  try {
    const {
      academicYearId,
      department = "CSE",
      yearNumber = 3,
      semesterNumber = 5,
      sectionName,
      sectionCode,
      classTeacherFacultyId,
      lectureHall = "316"
    } = req.body;

    if (!academicYearId || !sectionName) {
      return res.status(400).json({
        success: false,
        message: "Academic year and section name are required."
      });
    }

    const yearExists = await AcademicYear.findById(academicYearId);
    if (!yearExists) {
      return res.status(404).json({
        success: false,
        message: "Referenced academic year does not exist."
      });
    }

    const normalizedName = sectionName.trim().toUpperCase();
    const computedCode =
      sectionCode || `B.Tech-${semesterNumber} Sem-${department.trim()} ${normalizedName}/S`;

    const existing = await Section.findOne({
      academicYearId,
      department: department.trim(),
      semesterNumber: Number(semesterNumber),
      sectionName: normalizedName
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Section ${normalizedName} already exists for this academic semester.`
      });
    }

    const newSection = await Section.create({
      academicYearId,
      department: department.trim(),
      yearNumber: Number(yearNumber),
      semesterNumber: Number(semesterNumber),
      sectionName: normalizedName,
      sectionCode: computedCode,
      classTeacherFacultyId: classTeacherFacultyId || null,
      lectureHall: lectureHall.trim(),
      status: "ACTIVE"
    });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "SECTION_CREATED",
      targetEntity: "sections",
      targetEntityId: newSection._id,
      afterState: newSection.toObject(),
      reason: `Created section ${computedCode}`
    });

    const populated = await Section.findById(newSection._id)
      .populate("academicYearId", "yearLabel")
      .populate("classTeacherFacultyId", "name facultyCode");

    return res.status(201).json({
      success: true,
      message: "Section created successfully.",
      data: populated
    });
  } catch (error) {
    console.error("Create section error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create section."
    });
  }
};

// PUT / PATCH /api/sections/:id
// Edits section details and cascades relevant updates across enrollments
const updateSection = async (req, res) => {
  try {
    const {
      academicYearId,
      yearNumber,
      semesterNumber,
      sectionName,
      sectionCode,
      classTeacherFacultyId,
      lectureHall,
      status
    } = req.body;

    const section = await Section.findById(req.params.id);

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found."
      });
    }

    const beforeState = section.toObject();

    if (academicYearId) section.academicYearId = academicYearId;
    if (yearNumber !== undefined) section.yearNumber = Number(yearNumber);
    if (semesterNumber !== undefined) section.semesterNumber = Number(semesterNumber);
    if (sectionName) section.sectionName = sectionName.trim().toUpperCase();
    if (lectureHall) section.lectureHall = lectureHall.trim();
    if (status) section.status = status;

    if (classTeacherFacultyId !== undefined) {
      section.classTeacherFacultyId = classTeacherFacultyId || null;
    }

    // Recompute section code if name or semester changed
    if (sectionCode) {
      section.sectionCode = sectionCode.trim();
    } else if (sectionName || semesterNumber) {
      section.sectionCode = `B.Tech-${section.semesterNumber} Sem-${section.department} ${section.sectionName}/S`;
    }

    await section.save();

    // Cascade semesterNumber update to active student enrollments in this section
    if (semesterNumber !== undefined) {
      await StudentEnrollment.updateMany(
        { sectionId: section._id },
        { $set: { semesterNumber: Number(semesterNumber) } }
      );
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "SECTION_UPDATED",
      targetEntity: "sections",
      targetEntityId: section._id,
      beforeState,
      afterState: section.toObject(),
      reason: `Updated section ${section.sectionCode}`
    });

    const populated = await Section.findById(section._id)
      .populate("academicYearId", "yearLabel isActive")
      .populate("classTeacherFacultyId", "name facultyCode designation");

    return res.status(200).json({
      success: true,
      message: "Section updated successfully.",
      data: populated
    });
  } catch (error) {
    console.error("Update section error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update section."
    });
  }
};

// DELETE /api/sections/:id
// Cascade-deletes a section and ALL associated data (enrollments, students, timetables, sessions, entries, assignments)
const deleteSection = async (req, res) => {
  try {
    const { id } = req.params;
    const section = await Section.findById(id);

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found."
      });
    }

    // 1. Find all student enrollments for this section
    const enrollments = await StudentEnrollment.find({ sectionId: section._id });
    const studentIds = enrollments.map((e) => e.studentId);

    // 2. Find students who are ONLY enrolled in this section (or enrolled in this section)
    const studentsToDelete = await Student.find({ _id: { $in: studentIds } });
    const userIds = studentsToDelete.map((s) => s.userId).filter(Boolean);

    // 3. Delete related student data
    if (studentIds.length > 0) {
      await MidMark.deleteMany({ studentId: { $in: studentIds } });
      await AttendanceEntry.deleteMany({ studentId: { $in: studentIds } });
      await StudentEnrollment.deleteMany({ sectionId: section._id });
      await Student.deleteMany({ _id: { $in: studentIds } });
      if (userIds.length > 0) {
        await User.deleteMany({ _id: { $in: userIds } });
      }
    }

    // 4. Delete attendance sessions and entries for this section
    const sessions = await AttendanceSession.find({ sectionId: section._id }).select("_id");
    const sessionIds = sessions.map((s) => s._id);
    if (sessionIds.length > 0) {
      await AttendanceEntry.deleteMany({ attendanceSessionId: { $in: sessionIds } });
      await AttendanceSession.deleteMany({ sectionId: section._id });
    }

    // 5. Delete timetables, assignments, and import jobs for this section
    await Timetable.deleteMany({ sectionId: section._id });
    await FacultyAssignment.deleteMany({ sectionId: section._id });
    await ImportJob.deleteMany({ sectionId: section._id });

    // 6. Delete section itself
    await Section.deleteOne({ _id: section._id });

    // 7. Audit log
    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "SECTION_DELETED",
      targetEntity: "sections",
      targetEntityId: section._id,
      beforeState: section.toObject(),
      reason: `Permanently deleted section ${section.sectionCode} and cascaded deletion of ${studentIds.length} students, timetables, and attendance sessions.`
    });

    return res.status(200).json({
      success: true,
      message: `Section ${section.sectionName} and all associated students, timetables, and attendance records have been permanently deleted.`
    });
  } catch (error) {
    console.error("Delete section error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to delete section."
    });
  }
};

module.exports = {
  getSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection
};
