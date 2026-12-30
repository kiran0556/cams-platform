const mongoose = require("mongoose");
const attendanceService = require("../services/attendanceService");
const AttendanceSession = require("../models/AttendanceSession");
const AttendanceEntry = require("../models/AttendanceEntry");
const AcademicYear = require("../models/AcademicYear");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const StudentEnrollment = require("../models/StudentEnrollment");
const FacultyAssignment = require("../models/FacultyAssignment");

/**
 * Get faculty's scheduled classes for a specific date (strictly based on timetable)
 * Access: FACULTY
 */
exports.getFacultyTodayClasses = async (req, res) => {
  try {
    let facultyId = req.user.profileRef;
    if (!facultyId && req.user.role === "FACULTY") {
      const fac = await Faculty.findOne({ userId: req.user._id });
      if (fac) facultyId = fac._id;
    }

    if (!facultyId) {
      return res.status(403).json({
        success: false,
        message: "No associated faculty profile found for this account."
      });
    }

    const date = req.query.date || new Date().toISOString().split("T")[0];
    const schedule = await attendanceService.getFacultyScheduleForDate(facultyId, date);

    res.status(200).json({
      success: true,
      data: schedule
    });
  } catch (error) {
    console.error("Get faculty schedule error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve scheduled classes."
    });
  }
};

/**
 * Get student roster for a section to mark attendance
 * Access: FACULTY, HOD
 */
exports.getSectionRoster = async (req, res) => {
  try {
    const sectionId = req.params.sectionId || req.query.sectionId;
    if (!sectionId) {
      return res.status(400).json({
        success: false,
        message: "sectionId is required to fetch student roster."
      });
    }

    const roster = await attendanceService.getSectionStudentRoster(sectionId);

    res.status(200).json({
      success: true,
      count: roster.length,
      data: roster
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve student roster."
    });
  }
};

/**
 * Submit period attendance (marks absent students; others present; saves and locks)
 * Access: FACULTY
 */
exports.submitAttendance = async (req, res) => {
  try {
    let facultyId = req.user.profileRef;
    if (!facultyId && req.user.role === "FACULTY") {
      const fac = await Faculty.findOne({ userId: req.user._id });
      if (fac) facultyId = fac._id;
    }

    if (!facultyId) {
      return res.status(403).json({
        success: false,
        message: "Only authorized faculty can submit class attendance."
      });
    }

    const { sectionId, subjectId, periodNumber, date, absentStudentIds = [] } = req.body;

    if (!sectionId || !subjectId || !periodNumber || !date) {
      return res.status(400).json({
        success: false,
        message: "sectionId, subjectId, periodNumber, and date are required."
      });
    }

    const result = await attendanceService.submitAttendanceSession({
      facultyId,
      sectionId,
      subjectId,
      periodNumber: parseInt(periodNumber, 10),
      dateInput: date,
      absentStudentIds,
      userId: req.user._id,
      req
    });

    res.status(201).json({
      success: true,
      message: `Period ${periodNumber} attendance successfully submitted and locked. (${result.stats.totalPresent} Present, ${result.stats.totalAbsent} Absent)`,
      data: result.session,
      stats: result.stats
    });
  } catch (error) {
    console.error("Submit attendance error:", error.message);
    const statusCode =
      error.statusCode ||
      error.status ||
      (error.name === "CastError"
        ? 400
        : error.message.includes("Unauthorized")
        ? 403
        : error.message.includes("already been submitted")
        ? 409
        : 500);

    res.status(statusCode).json({
      success: false,
      message: statusCode >= 500 ? "Failed to submit attendance." : error.message
    });
  }
};

/**
 * Get student's personal attendance summary and subject breakdown
 * Access: STUDENT
 */
exports.getMyStudentAttendance = async (req, res) => {
  try {
    let studentId = req.user.profileRef;
    if (!studentId && req.user.role === "STUDENT") {
      const stud = await Student.findOne({ userId: req.user._id });
      if (stud) studentId = stud._id;
    }

    if (!studentId) {
      return res.status(403).json({
        success: false,
        message: "No associated student profile found for this user account."
      });
    }

    const summary = await attendanceService.getStudentAttendanceSummary(studentId);

    // Include full semester calendar dates (matching Faculty Record tab)
    const activeAy = await AcademicYear.findOne({ isActive: true }).lean() || await AcademicYear.findOne().sort({ startDate: -1 }).lean();
    const startDt = activeAy?.startDate ? new Date(activeAy.startDate) : new Date("2026-06-29T00:00:00.000Z");
    const endDt = activeAy?.endDate ? new Date(activeAy.endDate) : new Date("2026-10-31T00:00:00.000Z");
    const dates = [];
    const cursor = new Date(Date.UTC(startDt.getUTCFullYear(), startDt.getUTCMonth(), startDt.getUTCDate()));
    const limitEnd = new Date(Date.UTC(endDt.getUTCFullYear(), endDt.getUTCMonth(), endDt.getUTCDate()));
    while (cursor <= limitEnd && dates.length < 180) {
      if (cursor.getUTCDay() !== 0) {
        dates.push(cursor.toISOString().slice(0, 10));
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    // Include all subjects the student is enrolled in (via active section's FacultyAssignment)
    let enrolledSubjects = [];
    const enrollment = await StudentEnrollment.findOne({ studentId, enrollmentStatus: "ACTIVE" }).sort({ updatedAt: -1 }).lean();
    if (enrollment?.sectionId) {
      const assignments = await FacultyAssignment.find({
        sectionId: enrollment.sectionId,
        approvalStatus: { $ne: "REJECTED" }
      }).populate("subjectId", "courseCode courseTitle type").lean();
      const seenSub = new Set();
      for (const a of assignments) {
        if (!a.subjectId) continue;
        const sid = a.subjectId._id.toString();
        if (seenSub.has(sid)) continue;
        seenSub.add(sid);
        enrolledSubjects.push({
          subjectId: a.subjectId._id,
          courseCode: a.subjectId.courseCode || "",
          courseTitle: a.subjectId.courseTitle || a.subjectId.courseCode || "Subject",
          type: a.subjectId.type || "THEORY"
        });
      }
      enrolledSubjects.sort((a, b) => String(a.courseCode).localeCompare(String(b.courseCode)));
    }

    res.status(200).json({
      success: true,
      data: {
        ...summary,
        enrolledSubjects,
        semesterCalendar: {
          startDate: startDt.toISOString().slice(0, 10),
          endDate: limitEnd.toISOString().slice(0, 10),
          totalDays: dates.length,
          dates
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve student attendance."
    });
  }
};

/**
 * Get section attendance sessions for HOD/Faculty overview
 * Access: HOD, FACULTY
 */
exports.getSectionAttendanceOverview = async (req, res) => {
  try {
    const sectionId = req.params.sectionId || req.query.sectionId;
    const date = req.query.date || null;

    const sessions = await attendanceService.getSectionAttendanceSessions(sectionId, date);

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve section attendance overview."
    });
  }
};

/**
 * Get full session details with entry records
 * Access: HOD, FACULTY
 */
exports.getSessionDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const session = await AttendanceSession.findById(id)
      .populate("sectionId", "sectionName semesterNumber lectureHall")
      .populate("subjectId", "courseCode courseTitle type")
      .populate("facultyId", "name facultyCode")
      .populate("submittedBy", "name email");

    if (!session) {
      return res.status(404).json({ success: false, message: "Attendance session not found." });
    }

    const entries = await AttendanceEntry.find({ attendanceSessionId: id })
      .populate("studentId", "rollNumber name gender")
      .sort({ "studentId.rollNumber": 1 });

    res.status(200).json({
      success: true,
      data: {
        session,
        entries
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve session details."
    });
  }
};

/**
 * Get calendar-based attendance record matrix for a section (& optional subject) across semester duration
 * Access: HOD, FACULTY
 */
exports.getAttendanceRecordMatrix = async (req, res) => {
  try {
    const { sectionId, subjectId, startDate: qStart, endDate: qEnd } = req.query;
    if (!sectionId || !mongoose.isValidObjectId(sectionId)) {
      return res.status(400).json({
        success: false,
        message: "Valid sectionId is required."
      });
    }

    const activeAy = await AcademicYear.findOne({ isActive: true }).lean() || await AcademicYear.findOne().sort({ startDate: -1 }).lean();
    const startDt = qStart ? new Date(`${qStart}T00:00:00.000Z`) : (activeAy?.startDate ? new Date(activeAy.startDate) : new Date("2026-06-29T00:00:00.000Z"));
    const endDt = qEnd ? new Date(`${qEnd}T00:00:00.000Z`) : (activeAy?.endDate ? new Date(activeAy.endDate) : new Date("2026-10-31T00:00:00.000Z"));

    if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime()) || endDt < startDt) {
      return res.status(400).json({
        success: false,
        message: "Invalid semester duration dates."
      });
    }

    // Build list of working dates (excluding Sundays), capped at 180 days
    const dates = [];
    const cursor = new Date(Date.UTC(startDt.getUTCFullYear(), startDt.getUTCMonth(), startDt.getUTCDate()));
    const limitEnd = new Date(Date.UTC(endDt.getUTCFullYear(), endDt.getUTCMonth(), endDt.getUTCDate()));
    while (cursor <= limitEnd && dates.length < 180) {
      if (cursor.getUTCDay() !== 0) {
        dates.push(cursor.toISOString().slice(0, 10));
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const roster = await attendanceService.getSectionStudentRoster(sectionId);
    const sessionFilter = {
      sectionId,
      date: { $gte: startDt, $lte: new Date(limitEnd.getTime() + 86399999) }
    };
    if (subjectId && mongoose.isValidObjectId(subjectId)) {
      sessionFilter.subjectId = subjectId;
    }

    const sessions = await AttendanceSession.find(sessionFilter).select("_id date").lean();
    const sessDateMap = new Map(sessions.map((s) => [s._id.toString(), new Date(s.date).toISOString().slice(0, 10)]));
    const sessionIds = sessions.map((s) => s._id);

    const entries = sessionIds.length
      ? await AttendanceEntry.find({ attendanceSessionId: { $in: sessionIds } }).select("attendanceSessionId studentId status").lean()
      : [];

    const stuMap = new Map();
    for (const s of roster) {
      stuMap.set(String(s.studentId), {
        studentId: s.studentId,
        rollNumber: s.rollNumber,
        name: s.name,
        byDate: {}
      });
    }

    const dailyPresentCounts = {};
    for (const d of dates) dailyPresentCounts[d] = 0;

    for (const e of entries) {
      const dateStr = sessDateMap.get(String(e.attendanceSessionId));
      const row = stuMap.get(String(e.studentId));
      if (!dateStr || !row) continue;
      const code = e.status === "PRESENT" ? "P" : "A";
      // If multiple periods exist on the same date, mark "A" if absent in any, else "P"
      if (row.byDate[dateStr] !== "A") {
        row.byDate[dateStr] = code;
      }
    }

    for (const row of stuMap.values()) {
      for (const [d, status] of Object.entries(row.byDate)) {
        if (status === "P" && dailyPresentCounts[d] !== undefined) {
          dailyPresentCounts[d] += 1;
        }
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        startDate: startDt.toISOString().slice(0, 10),
        endDate: limitEnd.toISOString().slice(0, 10),
        totalDays: dates.length,
        dates,
        dailyPresentCounts,
        students: Array.from(stuMap.values())
      }
    });
  } catch (error) {
    console.error("Get attendance record matrix error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve attendance record matrix."
    });
  }
};