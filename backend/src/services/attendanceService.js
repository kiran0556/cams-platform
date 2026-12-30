const mongoose = require("mongoose");
const AttendanceSession = require("../models/AttendanceSession");
const AttendanceEntry = require("../models/AttendanceEntry");
const FacultyAssignment = require("../models/FacultyAssignment");
const StudentEnrollment = require("../models/StudentEnrollment");
const Section = require("../models/Section");
const AcademicYear = require("../models/AcademicYear");
const Timetable = require("../models/Timetable");
const Subject = require("../models/Subject");
const { logAuditEvent } = require("./auditService");

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/**
 * Normalize date string (YYYY-MM-DD) to midnight UTC
 */
function normalizeDate(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0));
}

/**
 * Get all scheduled classes for a faculty member on a specific date based STRICTLY on the published timetable
 */
async function getFacultyScheduleForDate(facultyId, dateInput) {
  const normalizedDate = normalizeDate(dateInput);
  const dayIndex = normalizedDate.getUTCDay();
  const dayOfWeek = DAY_NAMES[dayIndex];

  if (dayOfWeek === "SUN") {
    return {
      date: normalizedDate,
      dayOfWeek: "SUN",
      isSunday: true,
      classes: []
    };
  }

  // Find all approved faculty assignments for this faculty on this day
  const assignments = await FacultyAssignment.find({
    facultyId,
    dayOfWeek,
    approvalStatus: "APPROVED"
  })
    .sort({ periodNumber: 1 })
    .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber lectureHall")
    .populate("subjectId", "courseCode courseTitle type credits")
    .populate("academicYearId", "yearLabel isActive")
    .populate("timetableId", "status versionNumber periodsConfiguration");

  // Filter only assignments belonging to an active PUBLISHED timetable
  const activeAssignments = assignments.filter(
    (a) => a.timetableId && a.timetableId.status === "PUBLISHED"
  );

  // Cross-reference with AttendanceSession to see if attendance has already been taken
  const classes = [];
  for (const assign of activeAssignments) {
    const existingSession = await AttendanceSession.findOne({
      sectionId: assign.sectionId._id,
      date: normalizedDate,
      periodNumber: assign.periodNumber
    }).populate("submittedBy", "name email");

    // Standard SVREC timings
    const periodTimes = {
      1: "09:30 – 10:20",
      2: "10:20 – 11:10",
      3: "11:30 – 12:20",
      4: "12:20 – 01:10",
      5: "02:00 – 02:50",
      6: "02:50 – 03:40",
      7: "03:40 – 04:30"
    };

    classes.push({
      assignmentId: assign._id,
      timetableId: assign.timetableId._id,
      timetableVersion: assign.timetableId.versionNumber,
      section: assign.sectionId,
      subject: assign.subjectId,
      periodNumber: assign.periodNumber,
      periodTime: periodTimes[assign.periodNumber] || "Regular Period",
      dayOfWeek: assign.dayOfWeek,
      date: normalizedDate,
      isMarked: Boolean(existingSession),
      session: existingSession
        ? {
            id: existingSession._id,
            totalEnrolled: existingSession.totalEnrolled,
            totalPresent: existingSession.totalPresent,
            totalAbsent: existingSession.totalAbsent,
            isLocked: existingSession.isLocked,
            submittedAt: existingSession.submittedAt,
            submittedBy: existingSession.submittedBy?.name || "Faculty",
            status: existingSession.status
          }
        : null
    });
  }

  return {
    date: normalizedDate,
    dayOfWeek,
    isSunday: false,
    classes
  };
}

/**
 * Retrieve the enrolled student roster for a section
 */
async function getSectionStudentRoster(sectionId) {
  const enrollments = await StudentEnrollment.find({
    sectionId,
    enrollmentStatus: "ACTIVE"
  })
    .populate("studentId", "rollNumber name gender collegeEmail status")
    .sort({ rollNumberSnapshot: 1 });

  const roster = enrollments
    .filter((e) => e.studentId && (e.studentId.profileStatus === "ACTIVE" || !e.studentId.profileStatus))
    .map((e) => ({
      enrollmentId: e._id,
      studentId: e.studentId._id,
      rollNumber: e.studentId.rollNumber || e.rollNumberSnapshot,
      name: e.studentId.name,
      gender: e.studentId.gender,
      email: e.studentId.collegeEmail
    }));

  // Sort natural roll numbers (e.g. 24AM1A0501, 24AM1A0502...)
  roster.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));

  return roster;
}

/**
 * Submit period attendance strictly validated against published timetable
 */
function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function submitAttendanceSession({
  facultyId,
  sectionId,
  subjectId,
  periodNumber,
  dateInput,
  absentStudentIds = [],
  userId,
  req
}) {
  if (!Number.isInteger(periodNumber) || periodNumber < 1 || periodNumber > 10) {
    throw createHttpError("Invalid period number. Must be between 1 and 10.", 400);
  }

  const normalizedDate = normalizeDate(dateInput);
  if (Number.isNaN(normalizedDate.getTime())) {
    throw createHttpError("Invalid attendance date.", 400);
  }
  const dayIndex = normalizedDate.getUTCDay();
  const dayOfWeek = DAY_NAMES[dayIndex];

  if (dayOfWeek === "SUN") {
    throw createHttpError("Cannot submit attendance on a Sunday.", 400);
  }

  // 1. Strict Timetable Validation: verify active published timetable and assignment
  const publishedTimetable = await Timetable.findOne({
    sectionId,
    status: "PUBLISHED"
  }).sort({ versionNumber: -1 });

  if (!publishedTimetable) {
    throw createHttpError("No active published timetable found for this section.", 404);
  }

  let assignment = await FacultyAssignment.findOne({
    timetableId: publishedTimetable._id,
    facultyId,
    sectionId,
    subjectId,
    dayOfWeek,
    periodNumber,
    approvalStatus: "APPROVED"
  });

  // Allow faculty to submit attendance for a section+subject they are officially assigned to
  // (e.g. extra/substitute period or manual SessionsAssignments allocation)
  if (!assignment) {
    assignment = await FacultyAssignment.findOne({
      timetableId: publishedTimetable._id,
      facultyId,
      sectionId,
      subjectId,
      approvalStatus: "APPROVED"
    });
  }

  if (!assignment) {
    throw createHttpError(
      `Unauthorized: You are not assigned to teach this subject for this section according to the published timetable.`,
      403
    );
  }

  // 2. Uniqueness Validation: ensure no duplicate attendance session exists
  const existingSession = await AttendanceSession.findOne({
    sectionId,
    date: normalizedDate,
    periodNumber
  });

  if (existingSession) {
    throw createHttpError(
      `Attendance for Section on ${normalizedDate.toISOString().split("T")[0]} Period ${periodNumber} has already been submitted and locked.`,
      409
    );
  }

  // 3. Load section student roster
  const roster = await getSectionStudentRoster(sectionId);
  if (!roster || roster.length === 0) {
    throw createHttpError("No active enrolled students found in this section.", 400);
  }

  const absentSet = new Set(absentStudentIds.map((id) => id.toString()));
  const totalEnrolled = roster.length;
  const totalAbsent = absentSet.size;
  const totalPresent = totalEnrolled - totalAbsent;

  // 4. Create locked AttendanceSession
  const session = new AttendanceSession({
    academicYearId: assignment.academicYearId,
    sectionId,
    subjectId,
    facultyId,
    assignmentId: assignment._id,
    date: normalizedDate,
    dayOfWeek,
    periodNumber,
    totalEnrolled,
    totalPresent,
    totalAbsent,
    isLocked: true,
    submittedBy: userId,
    submittedAt: new Date(),
    status: "SUBMITTED"
  });

  await session.save();

  // 5. Batch insert AttendanceEntry records
  const entries = roster.map((student) => ({
    attendanceSessionId: session._id,
    studentId: student.studentId,
    status: absentSet.has(student.studentId.toString()) ? "ABSENT" : "PRESENT"
  }));

  await AttendanceEntry.insertMany(entries);

  // 6. Record Audit Log
  await logAuditEvent({
    req,
    actorUserId: userId,
    actorRole: req?.user?.role || "FACULTY",
    action: "ATTENDANCE_SUBMITTED",
    targetEntity: "AttendanceSession",
    targetEntityId: session._id,
    afterState: {
      sectionId,
      subjectId,
      periodNumber,
      date: normalizedDate,
      totalEnrolled,
      totalPresent,
      totalAbsent
    }
  });

  return {
    session,
    stats: {
      totalEnrolled,
      totalPresent,
      totalAbsent,
      percentage: totalEnrolled > 0 ? ((totalPresent / totalEnrolled) * 100).toFixed(1) : 0
    }
  };
}

/**
 * Get a specific student's attendance summary and subject breakdown
 */
async function getStudentAttendanceSummary(studentId) {
  // Find all attendance entries for this student
  const entries = await AttendanceEntry.find({ studentId })
    .populate({
      path: "attendanceSessionId",
      populate: [
        { path: "subjectId", select: "courseCode courseTitle credits type" },
        { path: "facultyId", select: "name facultyCode" },
        { path: "sectionId", select: "sectionName semesterNumber" }
      ]
    })
    .sort({ createdAt: -1 });

  let totalClasses = 0;
  let totalAttended = 0;
  const subjectMap = new Map();

  for (const entry of entries) {
    const session = entry.attendanceSessionId;
    if (!session || !session.subjectId) continue;

    totalClasses++;
    const isPresent = entry.status === "PRESENT";
    if (isPresent) totalAttended++;

    const subId = session.subjectId._id.toString();
    if (!subjectMap.has(subId)) {
      subjectMap.set(subId, {
        subjectId: session.subjectId._id,
        courseCode: session.subjectId.courseCode,
        courseTitle: session.subjectId.courseTitle,
        type: session.subjectId.type,
        facultyName: session.facultyId?.name || "Faculty",
        facultyCode: session.facultyId?.facultyCode || "",
        totalHeld: 0,
        attended: 0,
        absent: 0,
        percentage: 0
      });
    }

    const subData = subjectMap.get(subId);
    subData.totalHeld++;
    if (isPresent) subData.attended++;
    else subData.absent++;
    subData.percentage = parseFloat(((subData.attended / subData.totalHeld) * 100).toFixed(1));
  }

  const overallPercentage =
    totalClasses > 0 ? parseFloat(((totalAttended / totalClasses) * 100).toFixed(1)) : 0;

  return {
    totalClasses,
    totalAttended,
    totalAbsent: totalClasses - totalAttended,
    overallPercentage,
    subjects: Array.from(subjectMap.values()),
    recentEntries: entries.slice(0, 30).map((e) => ({
      id: e._id,
      date: e.attendanceSessionId.date,
      dayOfWeek: e.attendanceSessionId.dayOfWeek,
      periodNumber: e.attendanceSessionId.periodNumber,
      subjectCode: e.attendanceSessionId.subjectId.courseCode,
      subjectTitle: e.attendanceSessionId.subjectId.courseTitle,
      facultyCode: e.attendanceSessionId.facultyId?.facultyCode,
      status: e.status
    }))
  };
}

/**
 * Retrieve section attendance sessions for HOD/Faculty overview
 */
async function getSectionAttendanceSessions(sectionId, dateInput = null) {
  const filter = {};
  if (sectionId && sectionId !== "ALL") {
    filter.sectionId = sectionId;
  }
  if (dateInput) {
    filter.date = normalizeDate(dateInput);
  }

  const sessions = await AttendanceSession.find(filter)
    .sort({ date: -1, periodNumber: 1 })
    .populate("sectionId", "sectionName semesterNumber lectureHall")
    .populate("subjectId", "courseCode courseTitle type name code")
    .populate("facultyId", "name facultyCode")
    .populate("submittedBy", "name email");

  return sessions;
}

module.exports = {
  normalizeDate,
  getFacultyScheduleForDate,
  getSectionStudentRoster,
  submitAttendanceSession,
  getStudentAttendanceSummary,
  getSectionAttendanceSessions
};