# Student AMS — Student Academic Management System

A full-stack, role-based college and university academic management platform built with **React + TypeScript + Tailwind CSS**, **Node.js + Express.js**, and **MySQL**.

## Architecture & Project Structure

```text
student-ams/
├── frontend/
│   └── src/
│       ├── components/      # Reusable UI components, SVG charts, OpenStreetMap preview
│       ├── context/         # AuthContext (JWT session, notifications, connection mode)
│       ├── dashboards/      # Role-specific Admin, Faculty, and Student dashboards
│       ├── hooks/           # Browser Geolocation API hook
│       ├── layouts/         # Responsive SaaS sidebar & top navigation layout
│       ├── pages/           # Students, Faculty, Academics, GPS Attendance, Marks, Timetable, Reports, Settings
│       ├── services/        # Unified REST API client with automatic local Demo Mode fallback
│       └── types/           # TypeScript domain models
├── backend/
│   ├── config/              # Environment config and MySQL2 connection pool
│   ├── controllers/         # Auth, Student, Faculty, Academic, Attendance, Marks, Timetable, Admin
│   ├── middleware/          # JWT authentication, RBAC authorize(), error handlers
│   ├── routes/              # REST API routes (/api/*)
│   ├── services/            # Audit trail logger and notification dispatcher
│   ├── utils/               # Haversine GPS geofencing, anti-spoofing, grading computation
│   ├── tests/               # Node test suite for geo, grading, and RBAC security
│   ├── app.js               # Express app factory
│   └── server.js            # HTTP server bootstrap
└── database/
    ├── schema.sql           # Complete MySQL schema (student_ams_db, 18 tables)
    └── sample_data.sql      # Seeded demo data for Admin, Faculty, Students, and academic records
```

## Key Features

1. **Role-Based Portals (`ADMIN`, `FACULTY`, `STUDENT`)**:
   - Dedicated dashboards, route guards, and JWT authorization.
2. **GPS Location-Based Attendance**:
   - Faculty launch timed attendance sessions for assigned classes.
   - Students check in using the Browser Geolocation API.
   - Server validates coordinate integrity, runs anti-spoofing checks (null-island, zero-accuracy, mock flags, impossible velocity jumps), computes Haversine distance against configurable campus coordinates & radius (default 100m), prevents duplicate submissions, and logs rejected location attempts.
   - Faculty/Admin can correct attendance with mandatory audit-logged reasons.
3. **Marks & Examination Workflow**:
   - Admin creates examinations with configurable max internal/external marks, passing thresholds, and grading rules.
   - Faculty enter draft marks and submit to Admin for approval.
   - Admin edits marks (audit-logged) and publishes results, triggering student notifications.
   - Students view internal/external/total marks, grades, pass/fail status, and print/download mark sheets.
4. **Conflict-Free Weekly Timetable**:
   - Monday–Saturday schedule preventing duplicate classroom bookings, faculty overlaps, and section conflicts.
5. **Reports, Announcements & Notifications**:
   - Department counts, subject-wise attendance, exam performance, and faculty workload with CSV & print-ready PDF export.

## Setup Instructions

### 1. MySQL Database Setup
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/sample_data.sql
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MySQL credentials and JWT_SECRET
npm install
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Or run both concurrently from `student-ams/`:
```bash
npm install
npm run dev
```

> **Interactive Demo Mode:** If the Express/MySQL backend is not running locally, the frontend automatically activates persistent local Demo Mode so you can explore every workflow immediately.

## Seeded Demo Credentials
All seeded accounts use password: `Password@123`
- **Admin:** `admin@studentams.edu`
- **Faculty:** `priya.sharma@studentams.edu` / `rohan.verma@studentams.edu`
- **Student:** `aarav.patel@studentams.edu` / `diya.nair@studentams.edu` / `kabir.singh@studentams.edu`

## Verification
```bash
# Backend unit & RBAC tests
npm --prefix backend test

# Frontend TypeScript check & Vite production build
npm --prefix frontend run build
```
