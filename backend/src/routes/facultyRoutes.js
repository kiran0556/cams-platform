const express = require("express");
const {
  getFacultyList,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  resetFacultyPassword,
  getSessionsAssignmentsOverview,
  assignFacultyToSectionSubject,
  deleteFacultyAssignment,
  getMyFacultyAssignments
} = require("../controllers/facultyController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged);

// SessionsAssignments routes (must be before /:id)
router.get("/my/assignments", requireRole("FACULTY"), getMyFacultyAssignments);
router.get("/assignments/overview", requireRole("HOD"), getSessionsAssignmentsOverview);
router.post("/assignments/manual", requireRole("HOD"), assignFacultyToSectionSubject);
router.delete("/assignments/:assignmentId", requireRole("HOD"), deleteFacultyAssignment);

// HOD and Faculty can read faculty lists
router.get("/", requireRole("HOD", "FACULTY"), getFacultyList);
router.get("/:id", requireRole("HOD", "FACULTY"), getFacultyById);

// Only HOD can create, update, and delete faculty records
router.post("/", requireRole("HOD"), createFaculty);
router.patch("/:id", requireRole("HOD"), updateFaculty);
router.put("/:id", requireRole("HOD"), updateFaculty);
router.delete("/:id", requireRole("HOD"), deleteFaculty);
router.post("/:id/reset-password", requireRole("HOD"), resetFacultyPassword);

module.exports = router;
