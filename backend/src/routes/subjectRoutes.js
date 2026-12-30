const express = require("express");
const {
  getSubjects,
  createSubject
} = require("../controllers/subjectController");
const {
  requireAuth,
  requireRole,
  requirePasswordChanged
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requirePasswordChanged);

router.get("/", getSubjects);
router.post("/", requireRole("HOD"), createSubject);

module.exports = router;
