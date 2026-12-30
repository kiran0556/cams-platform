# College Academic Management System (CAMS)

**SVR Engineering College (Autonomous), Nandyal — Department of Computer Science & Engineering**

CAMS is a full-stack academic management platform built with **two independent React + Vite Progressive Web Apps (PWAs)** powered by **one shared Express + MongoDB backend**.

## Project Structure

```text
CAMS/
├── student_Frontend/   # Student Portal (React + Vite PWA)
├── staff_Frontend/     # HOD & Faculty Portal (React + Vite PWA)
├── backend/            # Shared Express 5 + Mongoose 9 REST API (Port 5000)
├── docs/               # Audit reports, phase fixes & responsive UI docs
└── frontend/           # Legacy frontend (kept for reference)
```

## Key Features

- **HOD Portal (`staff_Frontend`)**
  - Executive overview with compact KPI cards, section & lecture hall allocations, and semester duration setup.
  - Academic years, sections, student directory (manual CRUD + Excel bulk import), faculty directory, and password resets.
  - Timetable PDF/DOCX/XLSX upload, extraction, and publication.
  - **SessionsAssignments** view for subject-wise faculty allocation.
  - Read-only **Mid Marks** view (Section & dynamic Subject filters; marks entered by Faculty) and **Attendance Audit**.
- **Faculty Portal (`staff_Frontend`)**
  - Per-tab isolated session (`sessionStorage`) allowing simultaneous HOD & Faculty tabs in the same browser.
  - Assigned-only **Period-Wise Attendance** (inline toggle, Mark All Present/Absent, floating confirmation modal, semester **Record** calendar matrix) and **Audit Log**.
  - **Mid Marks** entry via floating **Mid 1 / Mid 2** popups (`Assignment + Descriptive = Total (30)`) with automatic **80% Best + 20% Min** weighted calculation.
- **Student Portal (`student_Frontend`)**
  - **Daily Attendance** matrix (enrolled subjects as rows × semester dates as columns) and **Subject-Wise Attendance Summary**.
  - **Internal Marks** grouped by subject with Mid 1, Mid 2, and **80% Best + 20% Min** total + CSV export.
  - Responsive **Timetable** (full matrix grid on desktop, day-wise period cards on mobile).
  - Notifications, performance overview, profile, and installable PWA support.

## Getting Started

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Fill in MONGODB_URI, JWT_ACCESS_SECRET, and HOD credentials
npm run dev            # Runs on http://localhost:5000/api
```

### 2. Staff Portal (HOD & Faculty)

```bash
cd staff_Frontend
npm install
cp .env.example .env   # Set VITE_API_BASE_URL=http://localhost:5000/api
npm run dev            # Usually http://localhost:5174
```

### 3. Student Portal

```bash
cd student_Frontend
npm install
cp .env.example .env   # Set VITE_API_BASE_URL=http://localhost:5000/api
npm run dev            # Usually http://localhost:5173 or 5175
```

## Production Build & Lint

Run inside `student_Frontend/` and `staff_Frontend/`:

```bash
npm run lint
npm run build
```

## Security Notes

- Never commit `.env` files, `JWT_ACCESS_SECRET`, database URIs, or uploaded student files under `backend/uploads/`.
- Both frontends enforce role-based authentication via the shared backend (`HOD`, `FACULTY`, `STUDENT`).
