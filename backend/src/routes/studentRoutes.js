const express = require("express");
const {
  getStudents,
  getStudentById,
  getMyStudentProfile,
  createStudent,
  updateStudent,
  deleteStudent,
  enrollStudent,
  resetStudentPassword
} = require("../controllers/studentController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged);

// Student self profile & marks (explicitly restricted to STUDENT role)
router.get("/my/profile", requireRole("STUDENT"), getMyStudentProfile);
router.get("/my/marks", requireRole("STUDENT"), getMyStudentProfile);

// HOD and Faculty can list students (Faculty for attendance rosters)
router.get("/", requireRole("HOD", "FACULTY"), getStudents);
router.get("/:id", requireRole("HOD", "FACULTY"), getStudentById);

// Only HOD can create, update, delete, enroll, or reset student passwords
router.post("/", requireRole("HOD"), createStudent);
router.patch("/:id", requireRole("HOD"), updateStudent);
router.put("/:id", requireRole("HOD"), updateStudent);
router.delete("/:id", requireRole("HOD"), deleteStudent);
router.post("/:id/enroll", requireRole("HOD"), enrollStudent);
router.post("/:id/reset-password", requireRole("HOD"), resetStudentPassword);

module.exports = router;
