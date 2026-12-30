const multer = require("multer");
const path = require("path");
const fs = require("fs");

const tempUploadDir = path.join(__dirname, "../../uploads/temp");
const timetableUploadDir = path.join(__dirname, "../../uploads/timetables");

[tempUploadDir, timetableUploadDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const tempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempUploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const timetableStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, timetableUploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `timetable-${uniqueSuffix}${ext}`);
  }
});

const excelFileFilter = (req, file, cb) => {
  const allowedExtensions = [".xlsx", ".xls"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedExtensions.includes(ext)) {
    const err = new Error("Invalid file format. Only Excel spreadsheets (.xlsx, .xls) are allowed.");
    err.statusCode = 400;
    return cb(err);
  }

  cb(null, true);
};

const timetableFileFilter = (req, file, cb) => {
  const allowedExtensions = [".pdf", ".docx", ".doc", ".xlsx", ".xls"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedExtensions.includes(ext)) {
    const err = new Error(
      "Invalid file format. Only PDF (.pdf), Word (.docx, .doc), or Excel (.xlsx, .xls) files are supported for timetables."
    );
    err.statusCode = 400;
    return cb(err);
  }

  cb(null, true);
};

const uploadExcel = multer({
  storage: tempStorage,
  fileFilter: excelFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

const uploadTimetable = multer({
  storage: timetableStorage,
  fileFilter: timetableFileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB limit
  }
});

module.exports = {
  uploadExcel,
  uploadTimetable
};
