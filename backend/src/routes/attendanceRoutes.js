const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendanceController");
const { requireAuth, requireRole, requirePasswordChanged } = require("../middleware/authMiddleware");

// All attendance routes require authentication and completed initial password change
router.use(requireAuth, requirePasswordChanged);

// 1. Faculty: Get today's scheduled classes from timetable & mark attendance
router.get("/faculty/today", requireRole("FACULTY"), attendanceController.getFacultyTodayClasses);

router.get("/roster", requireRole("FACULTY", "HOD"), attendanceController.getSectionRoster);
router.get("/section/:sectionId/students", requireRole("FACULTY", "HOD"), attendanceController.getSectionRoster);

router.post("/submit", requireRole("FACULTY"), attendanceController.submitAttendance);

// 2. Student: View personal attendance percentage & records
router.get(
  "/student/my-attendance",
  requireRole("STUDENT"),
  attendanceController.getMyStudentAttendance
);

// 3. HOD / Faculty: View section attendance overview & detailed session entries
router.get(
  "/section/overview",
  requireRole("HOD", "FACULTY"),
  attendanceController.getSectionAttendanceOverview
);
router.get(
  "/section/:sectionId/sessions",
  requireRole("HOD", "FACULTY"),
  attendanceController.getSectionAttendanceOverview
);

router.get("/session/:id", requireRole("HOD", "FACULTY"), attendanceController.getSessionDetails);
router.get("/record-matrix", requireRole("HOD", "FACULTY"), attendanceController.getAttendanceRecordMatrix);

module.exports = router;