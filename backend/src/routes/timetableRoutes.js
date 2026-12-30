const express = require("express");
const router = express.Router();
const timetableController = require("../controllers/timetableController");
const { requireAuth, requireRole, requirePasswordChanged } = require("../middleware/authMiddleware");
const { uploadTimetable } = require("../middleware/uploadMiddleware");

// All timetable routes require authentication and completed initial password change
router.use(requireAuth, requirePasswordChanged);

// Timetable media / PDF routes (authenticated)
router.get("/image/:sectionId", timetableController.getTimetableImage);
router.get("/pdf/:sectionId", timetableController.getTimetablePdf);

// Section Timetable: Accessible to authenticated users (HOD, FACULTY, or enrolled STUDENT)
router.get("/section/:sectionId", timetableController.getSectionTimetable);

// Timetable list: HOD and FACULTY
router.get("/", requireRole(["HOD", "FACULTY"]), timetableController.getTimetables);

// Timetable Upload, Draft Review, Editing, and Publication: HOD only
router.post(
  "/upload",
  requireRole(["HOD"]),
  uploadTimetable.single("file"),
  timetableController.uploadTimetable
);

router.get("/:id/draft", requireRole(["HOD"]), timetableController.getDraftTimetable);

router.put("/:id/draft", requireRole(["HOD"]), timetableController.updateDraftTimetable);

router.post("/:id/publish", requireRole(["HOD"]), timetableController.publishTimetable);

module.exports = router;