const express = require("express");
const {
  previewStudentImport,
  confirmStudentImport,
  getImportHistory,
  getImportJobById
} = require("../controllers/importController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");
const { uploadExcel } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged, requireRole("HOD"));

// Student spreadsheet preview & confirmation
router.post(
  "/students/preview",
  uploadExcel.single("file"),
  previewStudentImport
);

router.post("/students/:jobId/confirm", confirmStudentImport);

// Import history and job inspection
router.get("/history", getImportHistory);
router.get("/:jobId", getImportJobById);

module.exports = router;
