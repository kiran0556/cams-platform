# CAMS – Phase 2 Performance Benchmark Report

**Project:** College Academic Management System (CAMS) — SVR Engineering College (Autonomous), Nandyal  
**Test Database:** Isolated `mongodb://127.0.0.1:27017/cams_phase2_perf` (dropped cleanly after execution; production `cams` database untouched)  
**Benchmark Script:** `scratch/phase2_perf_suite.js` (Express 5 + Mongoose 9 + local MongoDB)

---

## 1. Benchmark Results (`task-6715`)

| # | Operation | Scale | HTTP Status | Latency (ms) | Assessment |
|---:|---|---|---:|---:|---|
| 0 | HOD Login (`POST /api/auth/login`) | baseline | 200 | 492.71 | Normal (bcrypt password compare) |
| 1 | Excel Import Preview (100 rows) | 100 students | 200 | 188.23 | Fast |
| 2 | Excel Import Confirm (100 rows) | 100 students | 200 | 80,676.16 | **Slow (P2 bottleneck — BUG-P2-004)** |
| 3 | Attendance Submit (100 students) | 100 students | 201 | 150.39 | Fast |
| 4 | Batch Marks Save (100 students) | 100 students | 200 | 939.22 | Acceptable |
| 5 | Excel Import Preview (1,000 rows) | 1,000 students | 200 | 206.33 | Fast |
| 6 | Student Search (1,100 students) | 1,100 students | 200 | 99.85 | Fast |
| 7 | Student Section Filter (1,100 students) | 1,100 students | 200 | 91.00 | Fast |
| 8 | HOD Overview Stats (1,100 students) | 1,100 students | 200 | 76.99 | Fast |
| 9 | Timetable Retrieval | 1,100 students | 200 | 29.48 | Fast |
| 10 | Student Attendance Aggregation (10,000+ entries in DB) | 10,000+ entries | 403 | 9.28 | **Blocked by `mustChangePassword: true` (not benchmarked at HTTP 200)** |
| 11 | HOD Overview Stats (1,100 students + 10,000+ entries) | 10,000+ entries | 200 | 71.28 | Fast |

> Note: An earlier partial run (`task-6701`) measured Excel Import Confirm (100 rows) at `87,060.96 ms` and Excel Import Preview (100 rows / 1,000 rows) at `270.31 ms` / `238.93 ms` before hitting a duplicate-key setup error in the test script (`Section B` already auto-created by the 1,000-row preview).

---

## 2. Key Performance Findings

### 2.1 Critical Bottleneck: Sequential Excel Import Confirmation (`BUG-P2-004`)
- **Observed:** Confirming 100 student rows took **80.68 s – 87.06 s** (~0.81–0.87 s per student). At this rate, a 1,000-row import would take **~13–15 minutes**, exceeding typical HTTP gateway timeouts (e.g., Render/Vercel/Nginx).
- **Root Cause:** `confirmStudentImportJob` in `backend/src/services/excelImportService.js` executes `bcrypt.hash(..., 10)` and multiple sequential Mongoose read/write queries per student inside a `for` loop.
- **Recommended Optimization:**
  1. Pre-fetch existing `User`, `Student`, and `StudentEnrollment` records in bulk using `$in`.
  2. Use `insertMany` / `bulkWrite` for new records.
  3. Generate temporary password hashes in parallel (with bounded concurrency) or defer account-creation jobs to an async queue with progress polling for large sheets (>200 rows).

### 2.2 Batch Marks Save Latency
- **Observed:** Saving 100 student marks took **939.22 ms**.
- **Assessment:** Acceptable for single-section (60–100 student) operations, though converting per-student upserts to `MidMark.bulkWrite()` would reduce this further if multi-section batch saves are used.

### 2.3 Query & Read Scalability
- Read operations at **1,100 students** and **10,000+ attendance entries** performed very well:
  - Timetable retrieval: `29.48 ms`
  - HOD Overview stats (1,100 students + 10,000+ entries): `71.28 ms`
  - Student section filter (`limit=50`): `91.00 ms`
  - Student search: `99.85 ms`
  - Attendance submit (100 students): `150.39 ms`

### 2.4 Benchmark Caveat
- **Row 10 (`Student Attendance Aggregation`)** returned HTTP `403` in `9.28 ms` because the test script signed a JWT for an imported student whose `mustChangePassword` flag was still `true`, so `requirePasswordChanged` correctly blocked the request. End-to-end 200 OK student attendance aggregation latency at 10,000+ entries remains **NOT TESTED** in this run.
- `Excel Import Confirm (1,000 rows)` was **not executed** via HTTP because sequential processing would exceed 12 minutes; the 1,000 additional students were bulk-inserted directly into MongoDB to benchmark read/search/filter/overview queries at 1,100-student scale.
