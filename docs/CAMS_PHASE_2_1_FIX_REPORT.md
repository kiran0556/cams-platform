# CAMS – Phase 2.1 Fix & Optimization Report

**Project:** College Academic Management System (CAMS) — SVR Engineering College (Autonomous), Nandyal  
**Phase:** Phase 2.1 — Functional Bug Fixes & Performance Optimization  
**Actual Workspace Directories:** `student_Frontend/` (Port 5173), `staff_Frontend/` (Port 5174), `backend/` (Port 5000), `docs/`, `frontend/` (legacy)  
**Test Databases:** Isolated `cams_phase2_test` and `cams_phase2_perf` (dropped cleanly after execution; production `cams` database untouched)

---

## 1. Summary of Bugs Fixed (7/7)

| Bug ID | Severity | Status | Modified Files | Root Cause & Fix Summary |
|---|---|---|---|---|
| `BUG-P2-001` | P2 | **FIXED** | `backend/src/middleware/uploadMiddleware.js`, `backend/src/server.js` | Multer `fileFilter` errors lacked `statusCode`, causing `500`. Tagged errors with `statusCode = 400`, handled `MulterError` (`LIMIT_FILE_SIZE` → `413`, others → `400`), and sanitized `500` responses so internal paths/stacks never leak. |
| `BUG-P2-002` | P2 | **FIXED** | `backend/src/server.js`, `backend/src/controllers/studentController.js`, `backend/src/controllers/sectionController.js`, `backend/src/controllers/facultyController.js` | Added centralized `CastError` → `400` in `server.js` and explicit `mongoose.isValidObjectId(req.params.id)` checks returning `400` before `findById` (preserving `404` for valid nonexistent IDs). |
| `BUG-P2-003` | P2 | **FIXED** | `backend/src/services/attendanceService.js`, `backend/src/controllers/attendanceController.js` | Added `createHttpError(message, statusCode)`. Tagged Sunday/invalid period/invalid date/empty roster as `400`, missing published timetable as `404`, unassigned faculty as `403`, and duplicate session as `409`. Updated controller to honor `error.statusCode`. |
| `BUG-P2-004` | P2 | **FIXED** | `backend/src/services/excelImportService.js` | Refactored `confirmStudentImportJob` to parse/deduplicate rows in memory, bulk-fetch existing `Student`/`User` docs via `$in`, generate one discarded 12-round bcrypt placeholder hash for unactivated accounts in the batch (while preserving unique per-student SHA-256 `createActivationToken(168)` codes/slips), and execute `insertMany` + `bulkWrite` instead of per-row queries. **100-row confirm dropped from 80,676.16 ms to 308.60 ms (261× faster); 1,000-row confirm completed in 871.26 ms.** |
| `BUG-P2-005` | P3 | **FIXED** | `backend/src/controllers/overviewController.js` | Changed empty-database `sectionBreakdown[].percentOfTotal` fallback from `"20.0"` to `"0.0"`. |
| `BUG-P2-006` | P3 | **FIXED** | `README.md` | Updated folder and command references from `student_Access` / `staff_Access` to actual directories `student_Frontend` / `staff_Frontend`. |
| `BUG-P2-007` | P4 | **FIXED** | `backend/src/controllers/authController.js`, `backend/src/controllers/marksController.js`, `backend/src/controllers/notificationController.js` | Replaced all 3 occurrences of deprecated `{ new: true }` with `{ returnDocument: "after" }`. Zero Mongoose deprecation warnings observed in Phase 2.1 test run. |

---

## 2. Investigation of Additional Test Discrepancies

1. **Attendance Roster Discrepancy (11 vs 10 students):**
   - Confirmed intentional test fixture behavior, **not** an enrollment bug. Test `HOD-STU-01` manually created 1 student (`244G1A0500`) in Section A before `IMP-05` imported 10 synthetic students (`244G1A0501`–`244G1A0510`) into the same Section A (`1 + 10 = 11`).
2. **Dashboard Empty Percentage Discrepancy:**
   - In Phase 2, `HOD-DASH-01` checked `totalStudents === 0 && totalFaculty === 0 && totalSections === 0` before any sections existed, which passed. Once a section existed with `0` students, `sectionBreakdown[0].percentOfTotal` returned `"20.0"`. Fixed and verified by new test `HOD-DASH-02` (`percentOfTotal=0.0`).
3. **Sunday Attendance Test:**
   - Explicitly tested with controlled Sunday date `2026-07-05` (`FAC-ATT-06` → HTTP `400`) and invalid period `99` (`FAC-ATT-07` → HTTP `400`).
4. **Student Attendance Aggregation Benchmark (10,000+ entries):**
   - Re-ran with `mustChangePassword: false` on the target student account; returned **HTTP `200 OK`** in **`23.24 ms`**.

---

## 3. Regression Test Results (`phase2_e2e_suite.js`)

**Summary:** **71 / 71 PASSED, 0 FAILED** (0 Mongoose deprecation warnings)

Key newly added / previously failing assertions now passing:
- `HOD-DASH-02`: Empty DB with section returns `percentOfTotal: "0.0"` → **PASS (`200`)**
- `IMP-01`: Non-Excel `.txt` upload rejected → **PASS (`400`)**
- `IMP-07`: Oversized Excel (>10 MB) rejected → **PASS (`413`)**
- `TT-01`: Non-supported timetable `.txt` upload rejected → **PASS (`400`)**
- `FAC-ATT-06`: Sunday attendance (`2026-07-05`) rejected → **PASS (`400`)**
- `FAC-ATT-07`: Invalid period (`99`) rejected → **PASS (`400`)**
- `INT-01`: Malformed ObjectId (`GET /api/students/not-a-valid-objectid`) → **PASS (`400`)**
- `INT-03`: Valid nonexistent ObjectId → **PASS (`404`)**
- `INT-02`: Orphaned enrollments / attendance entries → **PASS (`0` / `0`)**

---

## 4. Before-and-After Performance Benchmarks

| Operation | Scale | Phase 2 (Before) | Phase 2.1 (After) | HTTP Status |
|---|---|---:|---:|---:|
| HOD Login (`POST /api/auth/login`) | baseline | 492.71 ms | 91.86 ms | 200 |
| Excel Import Preview (100 rows) | 100 students | 188.23 ms | 50.91 ms | 200 |
| **Excel Import Confirm (100 rows)** | 100 students | **80,676.16 ms** | **308.60 ms** | 200 |
| Attendance Submit (100 students) | 100 students | 150.39 ms | 36.44 ms | 201 |
| Batch Marks Save (100 students) | 100 students | 939.22 ms | 174.05 ms | 200 |
| Excel Import Preview (1,000 rows) | 1,000 students | 206.33 ms | 52.97 ms | 200 |
| **Excel Import Confirm (1,000 rows)** | 1,000 students | *Skipped (>13 min)* | **871.26 ms** | 200 |
| Student Search | 1,100 students | 99.85 ms | 36.81 ms | 200 |
| Student Section Filter | 1,100 students | 91.00 ms | 28.19 ms | 200 |
| HOD Overview Stats | 1,100 students | 76.99 ms | 16.48 ms | 200 |
| Timetable Retrieval | 1,100 students | 29.48 ms | 7.82 ms | 200 |
| **Student Attendance Aggregation** | 10,000+ entries | *403 (blocked)* | **23.24 ms** | 200 |
| HOD Overview Stats | 10,000+ entries | 71.28 ms | 14.64 ms | 200 |

---

## 5. Browser Testing Status & Manual Checklist

Interactive browser automation was unavailable in this environment (Chrome DevTools remote debugging unavailable). Browser UI tests are marked **`NOT TESTED`**.

Manual smoke checklist before production deployment:
1. Student login (`student_Frontend`, port `5173`), mandatory password change, dashboard, attendance, timetable, published marks, notifications, logout.
2. Staff login (`staff_Frontend`, port `5174`) as HOD and Faculty.
3. HOD Excel import preview & confirm with a real `.xlsx` sheet and verify activation slips display.
4. HOD upload of an unsupported `.txt` file confirms clean `400` error banner in UI.
5. Faculty period attendance submission (and verify Sunday returns `400` toast/banner).
6. Installability check on Chrome/Edge for both `CAMS Student` and `CAMS Staff` PWAs.
