const {
  Student,
  Faculty,
  Section,
  Subject,
  Timetable,
  AttendanceSession,
  AttendanceEntry,
  StudentEnrollment,
  AcademicYear,
  ImportJob,
  AuditLog
} = require("../models");

// GET /api/overview/stats
const getOverviewStats = async (req, res) => {
  try {
    const [
      totalStudents,
      activeStudents,
      totalFaculty,
      activeFaculty,
      totalSections,
      totalSubjects,
      theorySubjects,
      labSubjects,
      totalTimetables,
      totalSessions,
      totalEntries,
      presentEntries,
      academicYears,
      sections,
      facultyList,
      recentImports
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ profileStatus: "ACTIVE" }),
      Faculty.countDocuments(),
      Faculty.countDocuments({ status: "ACTIVE" }),
      Section.countDocuments({ status: "ACTIVE" }),
      Subject.countDocuments(),
      Subject.countDocuments({ type: "THEORY" }),
      Subject.countDocuments({ type: { $in: ["LAB", "PRACTICAL"] } }),
      Timetable.countDocuments(),
      AttendanceSession.countDocuments(),
      AttendanceEntry.countDocuments(),
      AttendanceEntry.countDocuments({ status: "PRESENT" }),
      AcademicYear.find().sort({ startDate: -1 }),
      Section.find({ status: "ACTIVE" })
        .populate("classTeacherFacultyId", "name facultyCode designation")
        .populate("academicYearId", "yearLabel")
        .sort({ semesterNumber: 1, sectionName: 1 }),
      Faculty.find().select("designation status department gender"),
      ImportJob.find()
        .populate("uploadedBy", "name email")
        .populate("sectionId", "sectionName sectionCode")
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    // Overall attendance percentage
    const overallAttendanceRate = totalEntries > 0
      ? Number(((presentEntries / totalEntries) * 100).toFixed(1))
      : 0;

    // Section Breakdown with student count per section
    const sectionIds = sections.map((s) => s._id);
    const enrollmentCounts = await StudentEnrollment.aggregate([
      { $match: { sectionId: { $in: sectionIds }, enrollmentStatus: "ACTIVE" } },
      { $group: { _id: "$sectionId", count: { $sum: 1 } } }
    ]);
    const enrollmentMap = {};
    enrollmentCounts.forEach((e) => {
      enrollmentMap[e._id.toString()] = e.count;
    });

    const sectionBreakdown = sections.map((s) => {
      const count = enrollmentMap[s._id.toString()] || 0;
      const pct = totalStudents > 0 ? ((count / totalStudents) * 100).toFixed(1) : "0.0";
      const teacherStr = s.classTeacherFacultyId
        ? (s.classTeacherFacultyId.facultyCode ? `${s.classTeacherFacultyId.name} (${s.classTeacherFacultyId.facultyCode})` : s.classTeacherFacultyId.name)
        : "Faculty In-Charge";

      return {
        _id: s._id,
        sectionId: s._id,
        sectionName: s.sectionName,
        sectionCode: s.sectionCode,
        lectureHall: s.lectureHall || "316",
        semesterNumber: s.semesterNumber,
        yearNumber: s.yearNumber,
        academicYear: s.academicYearId?.yearLabel || "2026-27",
        classTeacher: teacherStr,
        classTeacherObj: s.classTeacherFacultyId ? {
          name: s.classTeacherFacultyId.name,
          facultyCode: s.classTeacherFacultyId.facultyCode,
          designation: s.classTeacherFacultyId.designation
        } : null,
        enrolledCount: count,
        enrolledStudents: count,
        percentOfTotal: pct
      };
    });

    // Faculty Designation Breakdown
    const designationMap = {};
    facultyList.forEach((f) => {
      const d = f.designation || "Assistant Professor";
      designationMap[d] = (designationMap[d] || 0) + 1;
    });
    const facultyDesignations = Object.entries(designationMap).map(([title, count]) => ({
      title,
      count
    }));

    // Student Gender Breakdown
    const [maleStudents, femaleStudents] = await Promise.all([
      Student.countDocuments({ gender: "M" }),
      Student.countDocuments({ gender: "F" })
    ]);

    const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];

    return res.status(200).json({
      success: true,
      data: {
        activeAcademicYear: activeYear ? activeYear.yearLabel : "2026-27",
        academicYearsCount: academicYears.length,
        summary: {
          totalStudents,
          activeStudents,
          totalFaculty,
          activeFaculty,
          totalSections,
          totalSubjects,
          theorySubjects,
          labSubjects,
          totalTimetables,
          totalSessions,
          overallAttendanceRate,
          maleStudents,
          femaleStudents
        },
        sectionBreakdown,
        facultyDesignations,
        recentImports
      }
    });
  } catch (error) {
    console.error("Get overview stats error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve overview statistics."
    });
  }
};

// GET /api/overview/audit-logs (HOD only)
const getAuditLogs = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.action && req.query.action !== "ALL") filter.action = req.query.action;
    if (req.query.actorRole && req.query.actorRole !== "ALL") filter.actorRole = req.query.actorRole;

    const logs = await AuditLog.find(filter)
      .populate("actorUserId", "name email role")
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    console.error("Get audit logs error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve audit logs."
    });
  }
};

module.exports = {
  getOverviewStats,
  getAuditLogs
};
