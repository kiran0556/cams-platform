const express = require("express");
const {
  getSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection
} = require("../controllers/sectionController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged);

// All authenticated roles can read sections
router.get("/", getSections);
router.get("/:id", getSectionById);

// Only HOD can create, update, and delete sections
router.post("/", requireRole("HOD"), createSection);
router.patch("/:id", requireRole("HOD"), updateSection);
router.put("/:id", requireRole("HOD"), updateSection);
router.delete("/:id", requireRole("HOD"), deleteSection);

module.exports = router;
