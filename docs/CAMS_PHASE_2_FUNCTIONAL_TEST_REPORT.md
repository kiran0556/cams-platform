# CAMS – Phase 2 Functional Test Report

**Project:** College Academic Management System (CAMS) — SVR Engineering College (Autonomous), Nandyal  
**Phase:** Phase 2 — Functional, Integration & Regression Testing  
**Test Database:** Isolated `mongodb://127.0.0.1:27017/cams_phase2_test` (dropped before & after execution; production `cams` database untouched)  
**Test Runner:** `scratch/phase2_e2e_suite.js` (HTTP integration against Express 5 server + Mongoose 9)

---

## 1. Executive Summary

| Suite / Check | Executed | Passed | Failed | Not Tested |
|---|---:|---:|---:|---:|
| Backend API Functional & Integration Suite (`phase2_e2e_suite.js`) | 66 | 63 | 3 | 0 |
| `student_Frontend` ESLint (`npm run lint`) | 1 | 1 | 0 | 0 |
| `student_Frontend` Production Build (`npm run build`) | 1 | 1 | 0 | 0 |
| `staff_Frontend` ESLint (`npm run lint`) | 1 | 1 | 0 | 0 |
| `staff_Frontend` Production Build (`npm run build`) | 1 | 1 | 0 | 0 |
| Backend JS Syntax Check (`node -c` on all `backend/src/**/*.js`) | 1 | 1 | 0 | 0 |
| PWA Static Manifest & Service Worker Audit | 2 | 2 | 0 | 0 |
| Interactive Browser UI / Live PWA Install Tests | 0 | 0 | 0 | Marked `NOT TESTED` (Chrome DevTools remote debugging unavailable) |

---

## 2. HOD Functional Testing

| Test ID | Feature | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| `SYS-01` | `GET /api/health` | `200` with `success: true` | `status=200` | PASS |
| `HOD-AUTH-01` | Invalid login credentials | `401 Unauthorized` | `status=401` | PASS |
| `HOD-AUTH-02` | Valid HOD login (`mustChangePassword: true`) | `200` + JWT + `mustChangePassword: true` | `status=200` | PASS |
| `HOD-AUTH-03` | Protected API blocked before password change | `403 Forbidden` | `status=403` | PASS |
| `HOD-AUTH-04` | Password policy (< 8 chars rejected) | `400 Bad Request` | `status=400` | PASS |
| `HOD-AUTH-05` | HOD initial password change | `200 OK` | `status=200` | PASS |
| `HOD-AUTH-06` | HOD re-login with new password | `200` + `mustChangePassword: false` | `status=200` | PASS |
| `HOD-DASH-01` | Empty DB overview stats | `200` with `0` students/faculty/sections | `students=0, faculty=0, sections=0` | PASS |
| `HOD-AY-01` | Create Academic Year `2026-27` | `201 Created` | `status=201` | PASS |
| `HOD-AY-02` | Duplicate Academic Year prevention | `409 Conflict` | `status=409` | PASS |
| `HOD-AY-03` | Edit Academic Year | `200 OK` | `status=200` | PASS |
| `HOD-SEC-01` | Create Section (`CSE` III-5-A) | `201 Created` | `status=201` | PASS |
| `HOD-SEC-02` | Duplicate Section prevention | `409 Conflict` | `status=409` | PASS |
| `HOD-SEC-03` | Edit Section (`lectureHall`) | `200 OK` | `status=200` | PASS |
| `HOD-SEC-04` | Delete empty test Section | `200 OK` | `status=200` | PASS |
| `HOD-SUB-01` | Create 3 CSE subjects | `201 Created` x 3 | `statuses=201,201,201` | PASS |
| `HOD-FAC-01` | Create 3 faculty + activation code issued | `201` + `activation.activationCode` | `status=201` | PASS |
| `HOD-FAC-02` | Duplicate faculty code/email prevention | `409 Conflict` | `status=409` | PASS |
| `HOD-FAC-03` | Edit faculty designation | `200 OK` | `status=200` | PASS |
| `HOD-STU-01` | Manual student creation + enrollment | `201 Created` | `status=201` | PASS |
| `HOD-STU-02` | Duplicate roll number handling | `200` with `isDuplicate: true` (upserted, no 2nd record) | `status=200, isDuplicate=true` | PASS |
| `HOD-STU-03` | Regex metacharacters in search (`[(.*+?^${}\|\\`) | `200 OK` (no ReDoS/crash) | `status=200` | PASS |
| `HOD-STU-04` | HOD reset student password | `200` + new `activationCode` | `status=200` | PASS |
| `IMP-01` | Reject unsupported file (`.txt`) on student import | `400 Bad Request` | `status=500` (Multer error unhandled) | FAIL |
| `IMP-02` | Reject empty Excel workbook | `400 Bad Request` | `status=400` | PASS |
| `IMP-03` | Reject Excel missing required columns | `400 Bad Request` | `status=400` | PASS |
| `IMP-04` | Preview 10 valid + 1 invalid student rows | `200` (`validRowsCount=10, invalidRowsCount=1`) | `valid=10, invalid=1` | PASS |
| `IMP-05` | Confirm import & issue 10 activation slips | `200` (`slips=10`) | `slips=10` | PASS |
| `IMP-06` | Repeated import flags duplicates | `200` (`duplicateCount=10, createdCount=0`) | `dupCount=10, created=0` | PASS |
| `TT-01` | Reject unsupported file (`.txt`) on timetable upload | `400 Bad Request` | `status=500` (Multer error unhandled) | FAIL |
| `TT-02` | Upload & parse `.xlsx` timetable as `DRAFT` | `201 Created` | `status=201` | PASS |
| `TT-03` | Retrieve draft timetable | `200 OK` | `status=200` | PASS |
| `TT-04` | Update draft timetable grid | `200 OK` | `status=200` | PASS |
| `TT-05` | Publish timetable & generate `FacultyAssignment`s | `200` + `18` `APPROVED` assignments | `status=200, assignments=18` | PASS |
| `HOD-ATT-01` | View section attendance sessions | `200 OK` | `status=200` | PASS |
| `HOD-MRK-01` | Create examination cycle `MID-1` | `201 Created` | `status=201` | PASS |
| `HOD-MRK-02` | Batch marks save with `sectionId: "ALL"` | `200 OK` (resolved via `StudentEnrollment`) | `status=200` | PASS |
| `HOD-MRK-03` | Publish section marks | `200 OK` | `status=200` | PASS |
| `AUD-01` | Retrieve audit logs | `200 OK` | `status=200` | PASS |

---

## 3. Faculty Functional Testing

| Test ID | Feature | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| `FAC-AUTH-01` | Activate faculty account with one-time code | `200 OK` | `status=200` | PASS |
| `FAC-AUTH-02` | Reject reused activation code | `401 Unauthorized` | `status=401` | PASS |
| `FAC-AUTH-03` | Faculty login after activation | `200 OK` + JWT | `status=200` | PASS |
| `FAC-ATT-01` | Load today's assigned timetable classes | `200 OK` | `status=200` | PASS |
| `FAC-ATT-02` | Load Section A student roster | `200 OK` (`11` students) | `count=11` | PASS |
| `FAC-ATT-03` | Submit attendance session & lock | `201 Created` | `status=201` | PASS |
| `FAC-ATT-04` | Reject duplicate attendance submission | `409 Conflict` | `status=409` | PASS |
| `FAC-ATT-05` | Block unassigned faculty from marking attendance | `403 Forbidden` | `status=403` | PASS |
| `FAC-MRK-01` | Load marks roster | `200 OK` | `status=200` | PASS |
| `FAC-MRK-02` | Save `DRAFT` marks (`0` and `24.5`) | `200 OK` | `status=200` | PASS |

---

## 4. Student Functional Testing

| Test ID | Feature | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| `STU-AUTH-01` | Reject invalid activation code | `401 Unauthorized` | `status=401` | PASS |
| `STU-AUTH-02` | Activate student via rollNumber + activationCode | `200 OK` | `status=200` | PASS |
| `STU-AUTH-03` | Concurrent activation race condition (2 simultaneous) | Only 1 succeeds (`200`), 1 rejected (`401`) | `statuses=200,401` | PASS |
| `STU-AUTH-04` | Student login with college email | `200 OK` + JWT | `status=200` | PASS |
| `STU-AUTH-05` | Student logout | `200 OK` | `status=200` | PASS |
| `STU-ATT-01` | Attendance percentage math (`0%`, `50%`, `75%`, `100%`) | Exact `0`, `50`, `75`, `100` | `p1=0, p2=50, p3=75, p4=100` | PASS |
| `STU-MRK-01` | Unpublished `DRAFT` marks hidden from student | `0` marks visible | `visibleCount=0` | PASS |
| `STU-MRK-02` | Published marks visible to student | `1` mark (`27`) visible | `count=1, marks=27` | PASS |
| `STU-PROF-01` | Student profile retrieval | `200 OK` with own rollNumber | `status=200, roll=244G1A0501` | PASS |
| `STU-NOTIF-01` | Broadcast notification + student fetch + mark read | `201` + `200` + `200` | `broadcast=201, notifId=true` | PASS |

---

## 5. RBAC & Data Integrity Testing

| Test ID | Feature | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| `RBAC-01` | Reject malformed/invalid JWT | `401 Unauthorized` | `status=401` | PASS |
| `RBAC-02` | Reject expired JWT | `401 Unauthorized` | `status=401` | PASS |
| `RBAC-03` | Faculty blocked from HOD overview API | `403 Forbidden` | `status=403` | PASS |
| `RBAC-04` | Student blocked from HOD/Faculty/other-section TT, allowed own TT | `403, 403, 403, 200` | `statuses=403,403,403,200` | PASS |
| `RBAC-05` | Unauthenticated timetable image/PDF blocked | `401, 401` | `statuses=401,401` | PASS |
| `INT-01` | Invalid ObjectId in `GET /api/students/:id` | `400` or `404` | `status=500` (`CastError`) | FAIL |
| `INT-02` | Zero orphaned `StudentEnrollment` / `AttendanceEntry` rows | `0` orphans | `orphanEnroll=0, orphanAtt=0` | PASS |

---

## 6. Build, Lint, Syntax & Static PWA Checks

- **`student_Frontend`**:
  - `npm run lint` (`eslint .`): **PASS** (0 errors, 0 warnings)
  - `npm run build` (`vite build`): **PASS** (`2328 modules transformed`, `dist/assets/index-C4-aeA_c.js` `380.08 kB`, built in `1.60s`)
  - `vercel.json`: SPA fallback rewrite `/(.*) -> /index.html` verified.
  - `public/manifest.json` & `public/sw.js`: Valid `CAMS Student` manifest (`standalone`, 192/512/maskable icons, shortcuts) and network-only `/api/` service worker verified.
- **`staff_Frontend`**:
  - `npm run lint` (`eslint .`): **PASS** (0 errors, 0 warnings)
  - `npm run build` (`vite build`): **PASS** (`2305 modules transformed`, `dist/assets/index-BvkVlR4i.js` `495.89 kB`, built in `1.88s`)
  - `vercel.json`: SPA fallback rewrite `/(.*) -> /index.html` verified.
  - `public/manifest.json` & `public/sw.js`: Valid `CAMS Staff` manifest and network-only `/api/` service worker verified.
- **`backend`**:
  - `node -c` across all `backend/src/**/*.js` files: **PASS** (`Backend syntax OK`).
- **Browser UI / Live PWA Installation**: **NOT TESTED** (Chrome DevTools remote debugging unavailable in this environment; manual browser smoke check required before production).
