const { Subject } = require("../models");
const { logAuditEvent } = require("../services/auditService");

// GET /api/subjects
const getSubjects = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;

    const subjects = await Subject.find(filter).sort({ courseCode: 1 });
    return res.status(200).json({
      success: true,
      data: subjects
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve subjects."
    });
  }
};

// POST /api/subjects
const createSubject = async (req, res) => {
  try {
    const { courseCode, courseTitle, department = "CSE", credits = 3.0, type = "THEORY", hoursRequired = 3 } = req.body;

    if (!courseCode || !courseTitle) {
      return res.status(400).json({
        success: false,
        message: "Course code and course title are required."
      });
    }

    const codeNormalized = courseCode.trim().toUpperCase();
    const existing = await Subject.findOne({ courseCode: codeNormalized });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Subject with code '${codeNormalized}' already exists.`
      });
    }

    const subject = await Subject.create({
      courseCode: codeNormalized,
      courseTitle: courseTitle.trim(),
      department: department.trim(),
      credits: Number(credits),
      type,
      hoursRequired: Number(hoursRequired),
      status: "ACTIVE"
    });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "SUBJECT_CREATED",
      targetEntity: "subjects",
      targetEntityId: subject._id,
      afterState: subject.toObject(),
      reason: `Added subject ${codeNormalized} - ${courseTitle}`
    });

    return res.status(201).json({
      success: true,
      message: "Subject created successfully.",
      data: subject
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create subject."
    });
  }
};

module.exports = {
  getSubjects,
  createSubject
};
