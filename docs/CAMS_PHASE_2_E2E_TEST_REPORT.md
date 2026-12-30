# CAMS – Phase 2 End-to-End (E2E) Test Report

**Project:** College Academic Management System (CAMS)  
**Scope:** Complete 24-Step Academic Lifecycle Verification across HOD, Faculty, and Student workflows using one shared backend and isolated test database (`cams_phase2_test`).

---

## 1. End-to-End Workflow Execution Trace

| Step | Actor | Operation | Endpoint / Action | Observed Result | Status |
|---:|---|---|---|---|---|
| 1 | HOD | Log in & complete forced initial password change | `POST /api/auth/login`, `POST /api/auth/change-password` | `200`, `mustChangePassword` flipped to `false` | PASS |
| 2 | HOD | Create Academic Year `2026-27` (Active) | `POST /api/academic-years` | `201`, `AcademicYear` persisted | PASS |
| 3 | HOD | Create Sections `CSE III-5-A` & `CSE III-5-B` | `POST /api/sections` | `201`, `Section` docs persisted | PASS |
| 4 | HOD | Create 3 Subjects (`23CS501`, `23CS502`, `23CS503`) | `POST /api/subjects` | `201` x 3 | PASS |
| 5 | HOD | Import 10 synthetic students via Excel (preview + confirm) | `POST /api/imports/students/preview`, `confirm` | `200`, 10 `User` + 10 `Student` + 10 `StudentEnrollment` + 10 activation slips | PASS |
| 6 | HOD | Create 3 Faculty accounts (`FAC01`, `FAC02`, `FAC03`) | `POST /api/faculty` | `201`, activation codes generated | PASS |
| 7 | HOD | Upload `.xlsx` timetable for Section A (`DRAFT`) | `POST /api/timetables/upload` | `201`, draft created | PASS |
| 8 | HOD | Edit draft timetable grid (MON–SAT, P1–P3) | `PUT /api/timetables/:id/draft` | `200`, grid saved | PASS |
| 9 | HOD | Publish timetable | `POST /api/timetables/:id/publish` | `200`, `18` `APPROVED` `FacultyAssignment` records created | PASS |
| 10 | Faculty | Activate `FAC01` with one-time activation code | `POST /api/auth/activate` | `200`, code invalidated after single use | PASS |
| 11 | Faculty | Log in as `FAC01` | `POST /api/auth/login` | `200`, JWT issued | PASS |
| 12 | Faculty | Load today's schedule & Section A roster (11 students) | `GET /api/attendance/faculty/today`, `GET /api/attendance/roster` | `200`, all 11 enrolled students returned | PASS |
| 13 | Faculty | Submit attendance across 4 sessions (0%, 50%, 75%, 100% cases) | `POST /api/attendance/submit` | `201`, sessions locked; duplicate (`409`) & unassigned (`403`) blocked | PASS |
| 14 | HOD | Create Examination `MID-1` | `POST /api/marks/examinations` | `201` | PASS |
| 15 | Faculty | Load marks roster & save `DRAFT` marks (`0` and `24.5`) | `GET /api/marks/roster`, `POST /api/marks/batch` | `200`, draft saved | PASS |
| 16 | Student | Activate account (`244G1A0501`) & log in | `POST /api/auth/activate`, `POST /api/auth/login` | `200`, atomic activation verified (`200, 401` on race) | PASS |
| 17 | Student | Check marks before publication | `GET /api/students/my/marks` | `200`, `0` marks visible (`DRAFT` hidden) | PASS |
| 18 | HOD | Save `SUBMITTED` marks (`sectionId: "ALL"`) & publish | `POST /api/marks/batch`, `POST /api/marks/publish` | `200`, marks published | PASS |
| 19 | Student | View published marks | `GET /api/students/my/marks` | `200`, `obtainedMarks: 27` visible | PASS |
| 20 | Student | View own section timetable (and blocked from Section B) | `GET /api/timetables/section/:id` | `200` for Section A, `403` for Section B | PASS |
| 21 | Student | View attendance percentages | `GET /api/attendance/student/my-attendance` | Exact `0%`, `50%`, `75%`, `100%` verified | PASS |
| 22 | Student | View profile & notifications (mark read) | `GET /api/students/my/profile`, `GET /api/notifications`, `PATCH .../read` | `200`, own profile & notification read status updated | PASS |
| 23 | HOD | Verify audit logs & database referential integrity | `GET /api/overview/audit-logs`, DB check | `200`, `0` orphaned enrollments or attendance entries | PASS |
| 24 | Student | Log out | `POST /api/auth/logout` | `200`, auth cookie cleared | PASS |

---

## 2. Database & Cross-Application Integrity Verification

- **Shared Database**: Verified `student_Frontend`, `staff_Frontend`, and `backend` operate against one centralized MongoDB schema (`User`, `Student`, `StudentEnrollment`, `Faculty`, `FacultyAssignment`, `AcademicYear`, `Section`, `Subject`, `Timetable`, `AttendanceSession`, `AttendanceEntry`, `Examination`, `MidMark`, `Notification`, `AuditLog`, `ImportJob`).
- **Orphan Check**: `0` orphaned `StudentEnrollment` records and `0` orphaned `AttendanceEntry` records after full E2E run.
- **Database Cleanup**: `cams_phase2_test` dropped cleanly after tests; production `cams` database was never modified.
