# CAMS – Deployment Readiness Report

**Overall Deployment Readiness Rating**: **`READY AFTER FIXES`**

Both `student_Access/` and `staff_Access/` build cleanly into static `dist/` bundles using `VITE_API_BASE_URL`, and `backend/` has `/api/health`, multi-origin CORS, and MongoDB Atlas compatibility. However, the following prerequisites and fixes must be completed before production deployment.

---

## 1. Deployment Target Architecture
- **Student Frontend (`student_Access/`)**: Vercel / Netlify / Cloudflare Pages (Root: `student_Access`, Build: `npm run build`, Output: `dist`)
- **Staff Frontend (`staff_Access/`)**: Vercel / Netlify / Cloudflare Pages (Root: `staff_Access`, Build: `npm run build`, Output: `dist`)
- **Shared Backend (`backend/`)**: Render / Railway / VPS (Root: `backend`, Build: `npm install`, Start: `npm start`)
- **Database**: MongoDB Atlas (M0 or higher)

---

## 2. Environment Variables Checklist

### Backend (`backend`)
- `PORT=5000`
- `NODE_ENV=production`
- `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cams`
- `JWT_ACCESS_SECRET=<strong-random-64-char-secret>`
- `TOKEN_EXPIRY=8h`
- `STUDENT_FRONTEND_URL=https://<student-domain>`
- `STAFF_FRONTEND_URL=https://<staff-domain>`
- `ALLOWED_ORIGINS=https://<student-domain>,https://<staff-domain>`
- `HOD_NAME`, `HOD_EMAIL`, `HOD_INITIAL_PASSWORD` (for initial `npm run seed:hod`)

### Student & Staff Frontends (`student_Access`, `staff_Access`)
- `VITE_API_BASE_URL=https://<backend-domain>/api`

---

## 3. Outstanding Blockers & Required Fixes Before Production

1. **Add `vercel.json` SPA Rewrite to `student_Access/`**:
   - `student_Access` uses `BrowserRouter`. Refreshing `/attendance`, `/marks`, or `/dashboard` on Vercel will return `404` unless `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` is added.
2. **File Storage Persistence (`backend/uploads/timetables/`)**:
   - `uploadMiddleware.js` and `timetableController.js` store uploaded PDFs and rendered PNGs on the local filesystem. Free-tier hosts like Render wipe local disk on restart/redeploy. Use persistent disk or cloud object storage (S3/Cloudinary).
3. **Remove Local Windows Path Fallback (`timetableController.js:574, 656`)**:
   - `"F:/SVREC/reference data"` does not exist on Linux/cloud hosts.
4. **Fix `saveBatchMarks` `sectionId === "ALL"` Bug (`marksController.js:348, 379`)**:
   - Resolve `sectionId` from `StudentEnrollment` instead of `Student.select("sectionId")`.
5. **Cross-Domain Cookie vs. Bearer Auth**:
   - `authController.js` sets `sameSite: "strict"` in `NODE_ENV=production`. Across separate domains (`vercel.app` vs `onrender.com`), cookies won't be sent cross-site; `api.js` Bearer token header handles auth, or configure `sameSite: "none"` with HTTPS.
6. **Copy `eslint.config.js` to `student_Access/` and `staff_Access/`**:
   - Restores `npm run lint` in CI/CD pipelines.
7. **Security Hardening**:
   - Replace predictable roll-number initial student passwords and `"faculty@123"` defaults; protect `/api/timetables/image/:sectionId` and `/pdf/:sectionId` with `requireAuth`.
