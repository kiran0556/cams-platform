const path = require("path");
const fs = require("fs");
const { ImportJob } = require("../models");
const {
  parseAndPreviewStudentExcel,
  confirmStudentImportJob
} = require("../services/excelImportService");

// In-memory or file map of pending job files
const jobFileMap = new Map();

// POST /api/imports/students/preview
const previewStudentImport = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No Excel file was uploaded."
      });
    }

    const {
      sectionId,
      academicYearId,
      academicYear,
      startYear,
      passingYear,
      currentYear,
      semesterNumber = 5,
      sectionName,
      roomNumber,
      lectureHall
    } = req.body;

    // Validate 4-year difference if start and passing years provided
    if (startYear && passingYear) {
      const s = Number(startYear);
      const p = Number(passingYear);
      if (p - s !== 4) {
        if (req.file?.path && fs.existsSync(req.file.path)) {
          try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(400).json({
          success: false,
          message: `Year of passing (${p}) must be exactly 4 years after year of started (${s}). Difference must be 4 years.`
        });
      }
    }

    if (!sectionId && !sectionName) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      return res.status(400).json({
        success: false,
        message: "Target academic section (or Section Name e.g. A, B) is required for student roster import."
      });
    }

    const preview = await parseAndPreviewStudentExcel({
      filePath: req.file.path,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedByUserId: req.user.id,
      sectionId,
      academicYearId,
      academicYear,
      startYear,
      passingYear,
      currentYear,
      semesterNumber: Number(semesterNumber),
      sectionName,
      roomNumber: roomNumber || lectureHall
    });

    jobFileMap.set(preview.jobId.toString(), req.file.path);

    return res.status(200).json({
      success: true,
      message: "Spreadsheet parsed and validation preview generated.",
      data: preview
    });
  } catch (error) {
    console.error("Preview student import error:", error.message);
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to parse Excel workbook."
    });
  }
};

// POST /api/imports/students/:jobId/confirm
const confirmStudentImport = async (req, res) => {
  try {
    const { jobId } = req.params;
    const filePath = jobFileMap.get(jobId.toString());

    const result = await confirmStudentImportJob({
      jobId,
      confirmedByUserId: req.user.id,
      filePath
    });

    // Clean up temporary file
    if (filePath && fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (e) {}
      jobFileMap.delete(jobId.toString());
    }

    return res.status(200).json({
      success: true,
      message: `Student roster processed successfully for Section CSE-${result.targetSectionName}: ${result.createdCount} new students enrolled, ${result.duplicateCount || 0} existing students updated (duplicate indicated).`,
      data: result
    });
  } catch (error) {
    console.error("Confirm student import error:", error.message);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to confirm student import."
    });
  }
};

// GET /api/imports/history
const getImportHistory = async (req, res) => {
  try {
    const filter = {};
    if (req.query.importType) filter.importType = req.query.importType;
    if (req.query.sectionId) filter.sectionId = req.query.sectionId;

    const jobs = await ImportJob.find(filter)
      .populate("uploadedBy", "name email")
      .populate("sectionId", "sectionName sectionCode")
      .populate("academicYearId", "yearLabel")
      .sort({ createdAt: -1 })
      .limit(30);

    return res.status(200).json({
      success: true,
      data: jobs
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve import history."
    });
  }
};

// GET /api/imports/:jobId
const getImportJobById = async (req, res) => {
  try {
    const job = await ImportJob.findById(req.params.jobId)
      .populate("uploadedBy", "name email")
      .populate("sectionId", "sectionName sectionCode");

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Import job not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: job
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve import job details."
    });
  }
};

module.exports = {
  previewStudentImport,
  confirmStudentImport,
  getImportHistory,
  getImportJobById
};
