# CAMS – Phase 1: Critical Bug Fixes & Security Hardening Report

**Architecture Preserved**: `student_Access` (Port 5173), `staff_Access` (Port 5174), `backend` (Port 5000), MongoDB (`cams`).

---

## 1. Modified & Created Files

### Backend (`backend/`)
- **Created**: `backend/src/utils/securityHelpers.js` (`escapeRegex`, `generateSecurePlaceholderHash`, `createActivationToken`, `hashActivationToken`)
- **Modified**:
  - `backend/src/models/User.js` (added `activationTokenHash` with `select: false`, `activationExpiresAt`)
  - `backend/src/models/AuditLog.js` (added explicit enum actions: `ACCOUNT_ACTIVATED`, `ACADEMIC_YEAR_CREATED`, `ACADEMIC_YEAR_UPDATED`, `SECTION_CREATED`, `SECTION_UPDATED`, `SECTION_DELETED`, `SUBJECT_CREATED`, `STUDENT_CREATED`, `STUDENT_UPDATED`, `STUDENT_DELETED`, `STUDENT_ENROLLED`, `FACULTY_CREATED`, `FACULTY_UPDATED`, `FACULTY_DELETED`)
  - `backend/src/controllers/marksController.js` (`saveBatchMarks` now resolves `sectionId` via `StudentEnrollment` when `sectionId === "ALL"` and validates `ObjectId`s)
  - `backend/src/controllers/authController.js` (removed predictable roll-number auto-provisioning & case-insensitive password fallback; escaped regex in login; enforced >= 8 char password policy; added `activateAccount` & `issueActivationCode`)
  - `backend/src/routes/authRoutes.js` (added `POST /api/auth/activate` and `POST /api/auth/activation-code`)
  - `backend/src/services/excelImportService.js` (escaped regex; replaced roll-number passwords with high-entropy hashes + 7-day `activationSlips` returned to HOD)
  - `backend/src/controllers/studentController.js` (escaped search/year/room regexes; replaced predictable passwords with `createActivationToken`; updated `resetStudentPassword` to revoke password and return 72h activation code; updated audit action)
  - `backend/src/controllers/facultyController.js` (removed `"faculty@123"` fallback; escaped search regex; enforced >= 8 char optional `initialPassword` or 7-day activation code; updated audit actions)
  - `backend/src/routes/studentRoutes.js` (explicit `requireRole("STUDENT")` on `/my/profile` and `/my/marks`)
  - `backend/src/routes/timetableRoutes.js` (moved `/image/:sectionId` and `/pdf/:sectionId` behind `requireAuth, requirePasswordChanged`)
  - `backend/src/controllers/timetableController.js` (added `canAccessSectionTimetable()` restricting `STUDENT` users to their own enrolled section; removed hardcoded `"F:/SVREC/reference data"` Windows path fallback)
  - `backend/src/controllers/academicYearController.js`, `sectionController.js`, `subjectController.js` (fixed audit action names)

### Student Frontend (`student_Access/`)
- **Created**: `eslint.config.js`, `vercel.json` (SPA rewrite), `src/context/authContextInstance.js`
- **Modified**: `src/context/AuthContext.jsx`, `src/hooks/useAuth.js`, `src/pages/LoginPage.jsx` (added HOD activation code flow), `src/pages/ForcePasswordChangePage.jsx` (min 8 chars), `src/components/ChangePasswordModal.jsx` (min 8 chars), `src/pages/TimetablePage.jsx` (authenticated blob image/PDF fetching, own-section display), `src/pages/NotificationsPage.jsx`

### Staff Frontend (`staff_Access/`)
- **Created**: `eslint.config.js`, `vercel.json` (SPA rewrite)
- **Modified**: `src/pages/StaffApp.jsx`:
  - Fixed falsy `|| 96.4` and `!== undefined ? ... : 27/28/1` attendance fallbacks to `?? 0` so genuine `0%` displays as `0%`.
  - Enforced minimum 8-character password policy.
  - Removed `"faculty@123"` default and updated `handleCreateFaculty` / `handleResetStudentPassword` / Excel import Step 3 to surface HOD activation codes & downloadable CSV slips.
  - Switched timetable image/PDF rendering to authenticated blob requests.

---

## 2. API & Schema Changes
- **New Auth Endpoints**:
  - `POST /api/auth/activate` (Public, rate-limited): Activates account with `{ identifier, activationCode, newPassword }` (>= 8 chars).
  - `POST /api/auth/activation-code` (`HOD` only): Issues a 72-hour one-time activation code for `{ userId }`.
- **Protected Timetable Media**: `GET /api/timetables/image/:sectionId` and `GET /api/timetables/pdf/:sectionId` now require `Authorization: Bearer` / cookie JWT and enforce student section isolation.
- **Database Schema Additions (Backward-Compatible)**:
  - `User`: added optional `activationTokenHash` (`select: false`) and `activationExpiresAt`.
  - `AuditLog`: expanded `action` enum (no existing data modified).

---

## 3. Verification Results (Actual Executed Outputs)
- **`student_Access` `npm run lint`**: **PASSED** (`0` errors, `0` warnings).
- **`student_Access` `npm run build`**: **PASSED** (`2328 modules transformed`, `dist/assets/index-CpdlsNKt.js`, 0 errors).
- **`staff_Access` `npm run build`**: **PASSED** (`2305 modules transformed`, `dist/assets/index-DRKwAr7d.js`, `1.06s`, 0 errors).
- **`staff_Access` `npm run lint`**: **FAILED** with **21 errors, 10 warnings** (pre-existing unused state variables and `exhaustive-deps` warnings inside legacy `StaffApp.jsx` after removing Student UI).
- **Backend JS Syntax (`node -c`)**: **PASSED** (`66` files checked, `0` failures).
- **Automated Security & Integration Verification (`verify_phase1.js`)**:
  - `GET /api/health` → `200 OK`
  - `GET /api/overview/stats` (HOD) → `200 OK`, `overallAttendanceRate: 0` (no fake `88.5%`)
  - `GET /api/attendance/faculty/today` (Faculty) → `200 OK`; `GET /api/overview/stats` (Faculty) → `403 Forbidden`
  - `GET /api/timetables/image/invalid` & `/pdf/invalid` (Unauthenticated) → `401 Unauthorized`
  - `GET /api/timetables/section/:otherSectionId` (Student) → `403 Forbidden`
  - `GET /api/students` (Student) → `403 Forbidden`
  - `POST /api/auth/change-password` (`newPassword: "short"`) → `400 Bad Request` (`"New password must be at least 8 characters long."`)
  - `POST /api/auth/login` with `identifier: ".*"` → `404` (regex safely escaped)
  - `mustChangePassword: true` bypass attempt → `403 Forbidden`
  - `POST /api/auth/logout` → `200 OK`, `Set-Cookie` cleared

---

## 4. Remaining Known Issues & Manual Configuration
1. **`staff_Access` ESLint Cleanup**: `StaffApp.jsx` still contains 21 unused legacy state variables (e.g. `studentTab`, `studentProfileData`, `importSubStep`) that trigger `no-unused-vars` in ESLint.
2. **Existing Unactivated Accounts**: Existing `User` records created before Phase 1 still have their prior bcrypt hashes; HOD can issue 72-hour activation codes via `Reset` (or `POST /api/auth/activation-code`) for any student/faculty needing onboarding.
3. **Production Deployment**: Set `STUDENT_FRONTEND_URL`, `STAFF_FRONTEND_URL`, `ALLOWED_ORIGINS`, and `VITE_API_BASE_URL` in Vercel/Render dashboards, and use persistent/cloud storage for `uploads/timetables/`.
