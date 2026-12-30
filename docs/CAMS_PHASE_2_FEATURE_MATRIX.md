# CAMS – Phase 2 Feature Verification Matrix

**Statuses:** `PASS` | `FAIL` | `PARTIALLY VERIFIED` | `NOT TESTED` | `NOT IMPLEMENTED`

| Module | Feature | Role | Test Method | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| Auth | Login (email / roll / facultyCode) | HOD / Faculty / Student | API Integration | `200` + JWT + user profile | Verified for all 3 roles | PASS |
| Auth | Mandatory initial password change | HOD / Faculty / Student | API Integration | `403` until changed; `200` after | Verified (`HOD-AUTH-03`, `05`) | PASS |
| Auth | One-time activation code & atomic race | Faculty / Student | API Integration | Single-use; 1 of 2 concurrent succeeds | Verified (`FAC-AUTH-01/02`, `STU-AUTH-02/03`) | PASS |
| Auth | Logout clears cookie | All | API Integration | `200` + cookie cleared | Verified (`STU-AUTH-05`) | PASS |
| HOD Dashboard | Empty & populated stats | HOD | API Integration | Accurate DB counts (0 when empty) | `students=0, faculty=0, sections=0` | PASS |
| Academic Year | Create / Edit / Duplicate check | HOD | API Integration | `201`, `200`, `409` | Verified (`HOD-AY-01..03`) | PASS |
| Section | Create / Edit / Delete / Duplicate check | HOD | API Integration | `201`, `200`, `200`, `409` | Verified (`HOD-SEC-01..04`) | PASS |
| Subject | Create & list subjects | HOD | API Integration | `201` x 3 | Verified (`HOD-SUB-01`) | PASS |
| Faculty Mgmt | Create / Edit / Duplicate / Activation | HOD | API Integration | `201`, `200`, `409` | Verified (`HOD-FAC-01..03`) | PASS |
| Student Mgmt | Manual Create / Search (regex safe) / Reset PW | HOD | API Integration | `201`, `200`, `200` | Verified (`HOD-STU-01..04`) | PASS |
| Excel Import | Preview / Confirm / Duplicate detection | HOD | API Integration | `200` + 10 slips + dup count | Verified (`IMP-02..06`) | PASS |
| Excel Import | Invalid `.txt` file rejection | HOD | API Integration | `400 Bad Request` | Returned `500` (`IMP-01`) | FAIL |
| Timetable | Upload `.xlsx` / Draft Edit / Publish | HOD | API Integration | `201`, `200`, 18 `FacultyAssignment`s | Verified (`TT-02..05`) | PASS |
| Timetable | Invalid `.txt` file rejection | HOD | API Integration | `400 Bad Request` | Returned `500` (`TT-01`) | FAIL |
| Timetable | Authenticated section access & media guard | All | API Integration | Own `200`, other `403`, unauth `401` | Verified (`RBAC-04`, `RBAC-05`) | PASS |
| Attendance | Today's classes & roster load | Faculty | API Integration | `200` + 11 students | Verified (`FAC-ATT-01/02`) | PASS |
| Attendance | Submit, lock, dup `409`, unassigned `403` | Faculty | API Integration | `201`, `409`, `403` | Verified (`FAC-ATT-03..05`) | PASS |
| Attendance | 0%, 50%, 75%, 100% math verification | Student | API Integration | Exact `0`, `50`, `75`, `100` | Verified (`STU-ATT-01`) | PASS |
| Attendance | Section sessions monitoring | HOD | API Integration | `200 OK` | Verified (`HOD-ATT-01`) | PASS |
| Marks | Exam creation, draft save, `ALL` sectionId, publish | HOD / Faculty | API Integration | `201`, `200`, `200`, `200` | Verified (`HOD-MRK-01..03`, `FAC-MRK-01/02`) | PASS |
| Marks | Draft hidden, published visible | Student | API Integration | `0` before, `1` (`27`) after | Verified (`STU-MRK-01/02`) | PASS |
| Notifications | Broadcast, fetch, mark read | HOD / Student | API Integration | `201`, `200`, `200` | Verified (`STU-NOTIF-01`) | PASS |
| Audit Logs | Retrieve audit trail | HOD | API Integration | `200 OK` | Verified (`AUD-01`) | PASS |
| Data Integrity | Invalid ObjectId handling | All | API Integration | `400` / `404` | Returned `500` (`INT-01`) | FAIL |
| Data Integrity | Zero orphaned records | System | DB Verification | `0` orphans | `0` orphans (`INT-02`) | PASS |
| Frontend Build | ESLint + Vite production build | Student & Staff | CLI (`npm run lint && build`) | 0 errors | Passed on both frontends | PASS |
| PWA Static | Manifest + Service Worker + Vercel rewrites | Student & Staff | Static File Audit | Valid JSON/SW/rewrites | Verified | PASS |
| Browser UI / PWA | Live browser rendering, responsiveness, offline install | Student & Staff | Browser Automation | UI & PWA functional | Chrome DevTools unavailable | NOT TESTED |
