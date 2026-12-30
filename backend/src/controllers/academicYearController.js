const { AcademicYear } = require("../models");
const { logAuditEvent } = require("../services/auditService");

// GET /api/academic-years
const getAcademicYears = async (req, res) => {
  try {
    const years = await AcademicYear.find().sort({ startDate: -1 });
    return res.status(200).json({
      success: true,
      data: years
    });
  } catch (error) {
    console.error("Get academic years error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve academic years."
    });
  }
};

// GET /api/academic-years/:id
const getAcademicYearById = async (req, res) => {
  try {
    const year = await AcademicYear.findById(req.params.id);
    if (!year) {
      return res.status(404).json({
        success: false,
        message: "Academic year not found."
      });
    }
    return res.status(200).json({
      success: true,
      data: year
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve academic year."
    });
  }
};

// POST /api/academic-years
const createAcademicYear = async (req, res) => {
  try {
    const { yearLabel, startDate, endDate, isActive } = req.body;

    if (!yearLabel || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Year label, start date, and end date are required."
      });
    }

    const existing = await AcademicYear.findOne({ yearLabel: yearLabel.trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Academic year '${yearLabel}' already exists.`
      });
    }

    // If marked active, deactivate other academic years
    if (isActive) {
      await AcademicYear.updateMany({}, { $set: { isActive: false } });
    }

    const newYear = await AcademicYear.create({
      yearLabel: yearLabel.trim(),
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      isActive: Boolean(isActive)
    });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "ACADEMIC_YEAR_CREATED",
      targetEntity: "academicYears",
      targetEntityId: newYear._id,
      afterState: newYear.toObject(),
      reason: `Created academic year ${yearLabel}`
    });

    return res.status(201).json({
      success: true,
      message: "Academic year created successfully.",
      data: newYear
    });
  } catch (error) {
    console.error("Create academic year error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create academic year."
    });
  }
};

// PATCH /api/academic-years/:id
const updateAcademicYear = async (req, res) => {
  try {
    const { yearLabel, startDate, endDate, isActive } = req.body;
    const year = await AcademicYear.findById(req.params.id);

    if (!year) {
      return res.status(404).json({
        success: false,
        message: "Academic year not found."
      });
    }

    const beforeState = year.toObject();

    if (isActive === true) {
      await AcademicYear.updateMany({ _id: { $ne: year._id } }, { $set: { isActive: false } });
      year.isActive = true;
    } else if (isActive === false) {
      year.isActive = false;
    }

    if (yearLabel) year.yearLabel = yearLabel.trim();
    if (startDate) year.startDate = new Date(startDate);
    if (endDate) year.endDate = new Date(endDate);

    await year.save();

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "ACADEMIC_YEAR_UPDATED",
      targetEntity: "academicYears",
      targetEntityId: year._id,
      beforeState,
      afterState: year.toObject(),
      reason: `Updated academic year ${year.yearLabel}`
    });

    return res.status(200).json({
      success: true,
      message: "Academic year updated successfully.",
      data: year
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update academic year."
    });
  }
};

module.exports = {
  getAcademicYears,
  getAcademicYearById,
  createAcademicYear,
  updateAcademicYear
};
