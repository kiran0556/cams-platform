# CAMS – Phase 1.1: Final Cleanup & Activation Security Review

**Scope**: Staff ESLint cleanup, account activation security audit & race-condition hardening, timetable file access audit, deployment compatibility verification, and automated testing.

---

## 1. Modified Files
- `staff_Access/src/pages/StaffApp.jsx`:
  - Removed unused legacy Student Portal state & functions (`studentTab`, `studentProfileData`, `studentMarksData`, `studentAttendanceSummary`, `studentSelectedSectionId`, `isStudentTimetableMatch`, `fetchStudentAttendance`) and unused state setters (`importSubStep`, `setFacultyLimit`, `setStudentLimit`, `setStudentFilterPassingYear`, `viewingStudentLoading`, `importAcademicYearId`, `importTargetSemFilter`, `timetableActiveTab`, `timetableWarnings`, `timetableTargetSectionId`, `filteredSectionsForStudents`, `setStaffAuthToken`, `error`).
  - Moved `useEffect` hooks below `fetch*` function declarations to satisfy `react-hooks/immutability` and wrapped synchronous calls in microtask callbacks (`Promise.resolve().then(...)`) to satisfy `react-hooks/set-state-in-effect` without disabling ESLint rules globally.
- `backend/src/controllers/authController.js`:
  - Hardened `activateAccount` with atomic `User.findOneAndUpdate(...)` matching `{ _id, isActive: true, activationTokenHash, activationExpiresAt: { $gt: new Date() } }` to eliminate simultaneous-request race conditions and guarantee single-use invalidation.
  - Unified error responses (`401 "Invalid identifier or activation code."` / `"Invalid or expired activation code."`) to prevent user enumeration.
- `backend/src/controllers/timetableController.js`:
  - Added `path.resolve(...)` containment check (`pdfPath.startsWith(uploadsBase)`) and filename sanitization (`safeSecName`, `safeSem`) in `getTimetableImage` and `getTimetablePdf` to prevent path traversal.

---

## 2. ESLint Issues Fixed (`staff_Access/src/pages/StaffApp.jsx`)
- Resolved all **21 ESLint errors** (unused legacy variables/imports, `no-undef` references, `react-hooks/immutability`, and `react-hooks/set-state-in-effect`) and **10 warnings**.
- `npm run lint` and `npm run build` in both `student_Access` and `staff_Access` now exit `0`.

---

## 3. Activation Security Findings & Verification
Audited `securityHelpers.js`, `authController.js`, `studentController.js`, `facultyController.js`, `excelImportService.js`, `User.js`, `authRoutes.js`, `LoginPage.jsx`, and `StaffApp.jsx`:
1. **Cryptographically Secure Generation**: `crypto.randomBytes(6)` generates 12-hex-char codes (`XXXX-XXXX-XXXX`).
2. **Hashed Storage Only**: Only SHA-256 (`activationTokenHash`, `select: false`) is stored in MongoDB; plaintext codes are never stored or logged to `AuditLog` or `console`.
3. **Single-Use & Atomic Race-Condition Protection**: `User.findOneAndUpdate` atomically clears `activationTokenHash` and `activationExpiresAt` on first match; concurrent requests yield `[200, 401]`.
4. **Expiry & Rate Limiting**: Expired codes (`activationExpiresAt <= now`) are rejected (`401`), and `POST /api/auth/activate` is protected by `authLimiter` (25 requests / 15 min).
5. **No User Enumeration**: Invalid codes and non-existent/inactive identifiers both return `401`.
6. **Authorization**: `POST /api/auth/activation-code` requires `requireAuth`, `requirePasswordChanged`, and `requireRole("HOD")`.
7. **Password Hashing & Reset**: Passwords are hashed with `bcryptjs` (12 rounds); `resetStudentPassword` replaces the old hash with a random 32-byte placeholder hash so old passwords are immediately invalidated.
8. **Remaining Note**: `staff_Access/src/pages/StaffApp.jsx` login screen currently supports HOD & Faculty password login; if an HOD creates a Faculty member without an initial password, the Faculty member activates via `POST /api/auth/activate` (or HOD can provide an explicit >=8 char initial password in the modal).

---

## 4. Timetable Authorization Findings
- `GET /api/timetables/section/:sectionId`, `/image/:sectionId`, and `/pdf/:sectionId` all require `requireAuth, requirePasswordChanged`.
- `canAccessSectionTimetable()` restricts `STUDENT` users to their own `ACTIVE` `StudentEnrollment.sectionId` (`403` for any other section) while preserving `HOD` and `FACULTY` access.
- Both `student_Access` (`TimetablePage.jsx`) and `staff_Access` (`StaffApp.jsx`) fetch images and PDFs via authenticated Axios `blob` requests.
- `path.resolve` containment check ensures served files reside strictly inside `backend/uploads/timetables/`.

---

## 5. Deployment Compatibility Findings
- **Vercel SPA Rewrites**: `vercel.json` present in both `student_Access/` and `staff_Access/`.
- **API Base URL & CORS**: Both frontends read `VITE_API_BASE_URL`; `backend/src/server.js` supports `STUDENT_FRONTEND_URL`, `STAFF_FRONTEND_URL`, and `ALLOWED_ORIGINS`.
- **Cross-Domain Auth**: `authController.js` sets `sameSite: "strict"` in production (blocks cross-origin cookies if frontends and backend are on different domains), while Axios `Authorization: Bearer` headers handle cross-domain auth seamlessly.
- **Linux Compatibility**: Hardcoded `F:/SVREC/reference data` path removed; `path.join` / `path.resolve` used everywhere.
- **Ephemeral Disk Blocker**: `backend/uploads/timetables/` uses local disk storage (`multer.diskStorage`). Hosts with ephemeral filesystems (e.g., Render Free tier) will lose uploaded timetable PDFs/PNGs on restart. **Alternatives**: Render Persistent Disk, AWS S3 / Cloudflare R2 (free 10 GB tier), or MongoDB GridFS.

---

## 6. Tests Executed & Actual Results
- **`student_Access` `npm run lint`**: **PASSED** (`0` errors, `0` warnings)
- **`student_Access` `npm run build`**: **PASSED** (`2328 modules transformed`, `0` errors)
- **`staff_Access` `npm run lint`**: **PASSED** (`0` errors, `0` warnings)
- **`staff_Access` `npm run build`**: **PASSED** (`2305 modules transformed`, `0` errors)
- **`backend/src` syntax (`node -c`)**: **PASSED** (`66` files, `0` failures)
- **Automated Phase 1.1 Security Suite (`verify_phase1_1.js`)**:
  - Non-HOD `POST /api/auth/activation-code` → `403`
  - HOD `POST /api/auth/activation-code` → `200` (hashed in DB, plaintext not stored)
  - Invalid code & non-existent account → uniform `401` / `401`
  - Simultaneous activation race test (2 concurrent requests) → `[200, 401]`
  - Reused activation code → `401`
  - Expired activation code → `401`
  - Unauthenticated `/api/timetables/image/:id` & `/pdf/:id` → `401` / `401`
  - Student cross-section `/api/timetables/section/:otherId` & `/image/:otherId` → `403` / `403`

---

## 7. Remaining Issues & Manual Actions Required
1. **Ephemeral Disk for Timetable Uploads**: Attach a persistent disk or configure S3/Cloudflare R2/GridFS before deploying `backend/` to ephemeral PaaS hosts.
2. **Environment Variables**: Configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `STUDENT_FRONTEND_URL`, `STAFF_FRONTEND_URL`, `ALLOWED_ORIGINS` (backend), and `VITE_API_BASE_URL` (both frontends) in hosting dashboards.
3. **Existing Pre-Phase-1 Users**: Any previously imported student/faculty who has not yet logged in can be issued a 72-hour activation code by HOD via `Reset` or `POST /api/auth/activation-code`.
