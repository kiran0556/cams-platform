const express = require("express");
const {
  getAcademicYears,
  getAcademicYearById,
  createAcademicYear,
  updateAcademicYear
} = require("../controllers/academicYearController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged);

// All authenticated roles can read academic years (needed for dropdowns)
router.get("/", getAcademicYears);
router.get("/:id", getAcademicYearById);

// Only HOD can create and update academic years
router.post("/", requireRole("HOD"), createAcademicYear);
router.patch("/:id", requireRole("HOD"), updateAcademicYear);

module.exports = router;
