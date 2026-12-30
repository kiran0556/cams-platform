const express = require("express");
const {
  getExaminations,
  createExamination,
  getMarksRoster,
  getCombinedMarksRoster,
  getSectionSubjects,
  saveBatchMarks,
  publishSectionMarks
} = require("../controllers/marksController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged);

// All authenticated roles can list examination cycles
router.get("/examinations", getExaminations);

// Only HOD can create examination cycles
router.post("/examinations", requireRole("HOD"), createExamination);

// HOD and Faculty can view roster and section subjects; ONLY Faculty can enter/edit mid marks
router.get("/roster", requireRole(["HOD", "FACULTY"]), getMarksRoster);
router.get("/combined-roster", requireRole(["HOD", "FACULTY"]), getCombinedMarksRoster);
router.get("/section-subjects", requireRole(["HOD", "FACULTY"]), getSectionSubjects);
router.post("/batch", requireRole(["FACULTY"]), saveBatchMarks);

// Only HOD can officially publish section marks to student portals
router.post("/publish", requireRole(["HOD"]), publishSectionMarks);

module.exports = router;
