# CAMS – Phase 2 Bug Report

**Classification Scale:**  
- **P0**: Critical security vulnerability or data loss  
- **P1**: Major functionality broken  
- **P2**: Partial functionality or incorrect calculation / error status  
- **P3**: Minor UI, documentation, or usability issue  
- **P4**: Improvement suggestion  

---

## Summary by Severity

| Severity | Found | Fixed in Phase 2 | Remaining |
|---|---:|---:|---:|
| P0 (Critical) | 0 | 0 | 0 |
| P1 (Major) | 0 | 0 | 0 |
| P2 (Moderate) | 4 | 0 | 4 |
| P3 (Minor) | 2 | 0 | 2 |
| P4 (Improvement) | 1 | 0 | 1 |
| **Total** | **7** | **0** | **7** |

*(Per Phase 2 guidelines, no P0/P1 bugs were found; P2–P4 issues are documented below without modifying source code.)*

---

## Detailed Bug Log

### BUG-P2-001 (P2) — Unsupported file upload returns HTTP 500 instead of 400
- **Module:** File Upload / Excel Import / Timetable Upload
- **Tests Affected:** `IMP-01`, `TT-01`
- **Description:** Uploading a `.txt` file to `/api/imports/students/preview` or `/api/timetables/upload` triggers `multer`'s `fileFilter` callback with `new Error("Invalid file format...")`, which propagates to `server.js` global error handler and returns `500 Internal Server Error`.
- **Expected Behavior:** `400 Bad Request` with JSON error message.
- **Actual Behavior:** `500 Internal Server Error`.
- **Affected Files:** `backend/src/middleware/uploadMiddleware.js`, `backend/src/server.js` (global error handler).
- **Recommended Fix:** Tag fileFilter errors with `err.statusCode = 400` (or handle `MulterError` / file validation errors in `server.js` global error middleware to return `400`).

### BUG-P2-002 (P2) — Invalid ObjectId in route parameter returns HTTP 500
- **Module:** Student / Section / Faculty Controllers
- **Tests Affected:** `INT-01`
- **Description:** Requesting `GET /api/students/not-a-valid-objectid` throws Mongoose `CastError` and returns `500 Internal Server Error`.
- **Expected Behavior:** `400 Bad Request` (or `404 Not Found`).
- **Actual Behavior:** `500 Internal Server Error`.
- **Affected Files:** `backend/src/controllers/studentController.js` (`getStudentById`), and similar `:id` handlers.
- **Recommended Fix:** Validate `mongoose.isValidObjectId(req.params.id)` at controller entry or catch `err.name === "CastError"` and return `400`.

### BUG-P2-003 (P2) — Attendance Sunday / business validation error returns HTTP 500
- **Module:** Attendance Submission
- **Tests Affected:** Observed during `FAC-ATT-05` initial run (`2026-07-05` Sunday)
- **Description:** `attendanceService.submitAttendanceSession` throws `new Error("Cannot submit attendance on a Sunday.")`, and `attendanceController.submitAttendance` catches generic errors without status codes and returns `500` instead of `400`.
- **Expected Behavior:** `400 Bad Request`.
- **Actual Behavior:** `500 Internal Server Error`.
- **Affected Files:** `backend/src/services/attendanceService.js`, `backend/src/controllers/attendanceController.js`.
- **Recommended Fix:** Attach `err.statusCode = 400` on validation errors in `attendanceService.js` and use `error.statusCode || 500` in `attendanceController.js`.

### BUG-P2-004 (P2 - Performance) — Sequential Excel Import Confirmation scales slowly (~87s for 100 rows)
- **Module:** Student Excel Import (`confirmStudentImportJob`)
- **Tests Affected:** Performance Benchmark (`Excel Import Confirm (100 rows)`)
- **Description:** `confirmStudentImportJob` executes `bcrypt.hash(..., 10)` and 4–6 Mongoose queries sequentially per student row, taking **87,060.96 ms (87.06s)** for 100 students and >12 minutes for 1,000 students.
- **Expected Behavior:** Batch or parallelized processing completing 100 rows in <5s and 1,000 rows well within HTTP request limits (or asynchronous background job).
- **Affected Files:** `backend/src/services/excelImportService.js`.
- **Recommended Fix:** Pre-fetch existing Users/Students/Enrollments in bulk (`$in`), use `insertMany` / `bulkWrite`, and consider background job status polling for >200 rows.

### BUG-P2-005 (P3) — Empty DB `sectionBreakdown[].percentOfTotal` defaults to `"20.0"`
- **Module:** HOD Overview Stats
- **Description:** In `backend/src/controllers/overviewController.js` line 79, when `totalStudents === 0` and sections exist, `percentOfTotal` evaluates to `"20.0"` instead of `"0.0"`.
- **Affected Files:** `backend/src/controllers/overviewController.js` (line 79).
- **Recommended Fix:** Change fallback `"20.0"` to `"0.0"`.

### BUG-P2-006 (P3) — `README.md` folder names out of sync with workspace
- **Module:** Documentation
- **Description:** Root `README.md` references `student_Access` and `staff_Access`, whereas the actual workspace directories are `student_Frontend` and `staff_Frontend`.
- **Recommended Fix:** Update `README.md` references in Phase 3/documentation cleanup.

### BUG-P2-007 (P4) — Mongoose deprecation warning for `{ new: true }`
- **Module:** Backend Controllers/Services
- **Description:** Node logs `[MONGOOSE] Warning: the 'new' option for findOneAndUpdate() is deprecated. Use returnDocument: 'after' instead` in `marksController.js` and `notificationController.js`.
- **Recommended Fix:** Replace `{ new: true }` with `{ returnDocument: "after" }`.
