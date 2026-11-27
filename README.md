# Asmita 2026 — Annual Sports Fest of IIIT Allahabad

[![Node.js](https://img.shields.io/badge/Node.js-v24.x-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-blue.svg)](https://www.postgresql.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com/)

> **“Divided by Games, United by Asmita”**  
> Premier full-stack collegiate sports fest management platform for **Asmita 2026**, the Annual Inter-College Sports Fest of the Indian Institute of Information Technology Allahabad (IIIT Allahabad), taking place **December 10–12, 2026**.

---

## 1. Official Event Information (Extracted from Official PDFs)

All fest details, dates, sports disciplines, coordinator rosters, and passes are derived directly from the official event documents:
- **Primary Source 1:** `ASMITA_26_Invitation.pdf`
- **Primary Source 2:** `local_ASMITA_26_INVITATION.pdf`

| Field | Official Value |
|---|---|
| **Event Name** | ASMITA '26 (Asmita 2026) — Annual Inter-College Sports Fest |
| **Host Institution** | Indian Institute of Information Technology Allahabad (IIIT-A) |
| **Campus Address** | Devghat Jhalwa, Prayagraj, Uttar Pradesh - 211015, India |
| **Official Dates** | **December 10 – 12, 2026** (3 Days) |
| **Official Slogan** | *“Divided by Games, United by Asmita”* |
| **Official Fest Email** | `asmita@iiita.ac.in` |

### Official Student Organizing Council (Page 3 of PDFs)

| Name | Role | Contact Number | Official Email |
|---|---|---|---|
| **Rehan Farishta** | President, Sports Council | +91 82698 89990 | `iit2024267@iiita.ac.in` |
| **Ayush Anand** | Overall Coordinator | +91 84206 34559 | `iit2024246@iiita.ac.in` |
| **Himanshu Sharma** | Overall Coordinator | +91 77428 49007 | `imb2025021@iiita.ac.in` |
| **Akshay Kumar** | Hospitality Coordinator | +91 74494 01773 | `iit2024204@iiita.ac.in` |
| **Sudhanshu** | PR Coordinator | +91 98919 07290 | `iit2024081@iiita.ac.in` |

### 15 Official Sports Disciplines

1. **Aquatics** (Swimming — Freestyle, Butterfly, Breaststroke, Relays)
2. **Athletics** (Track & Field Sprints, Jumps, Throws)
3. **Badminton** (Indoor Courts Singles & Doubles)
4. **Basketball** (Court 5v5 Tournament)
5. **Cricket** (T20 Inter-Collegiate Championship)
6. **Football** (Turf 11v11 Tournament)
7. **Kabaddi** (Indoor Mat Tournament)
8. **Lawn Tennis** (Synthetic Hard Courts)
9. **Squash** (Glass-Back Court Singles)
10. **Table Tennis** (Singles, Doubles & Team Events)
11. **Volleyball** (Outdoor Floodlit 6v6 Court)
12. **Powerlifting** (Squat, Bench Press, Deadlift by weight category)
13. **Kho-Kho** (Outdoor Arena Tag Tournament)
14. **Chess** (FIDE Classical & Rapid Swiss Tournament)
15. **Carrom** (AICF Board Singles & Doubles)

---

## 2. Document Conflict & Registration Discrepancy Report

An explicit discrepancy was identified between the two uploaded invitation documents regarding registration fees and included benefits:

| Source Document | Registration Fee | Inclusions / Benefits | Target Audience |
|---|---|---|---|
| **`ASMITA_26_Invitation.pdf`** | **₹ 2,100 + GST / Person** | • 3 Days Accommodation<br>• 3 Days Food<br>• Welcome Goodies<br>• Local Transport | Visiting Outstation Delegations & Contingents |
| **`local_ASMITA_26_INVITATION.pdf`** | **₹ 750 + GST / Person** | • Welcome Goodies<br>• Refreshments<br>• Trophies, Medals & Certificates<br>*(No stay/lodging included)* | Local Participants & Direct Athlete Entries |

> [!NOTE]
> **Resolution:** Instead of discarding either source, both options have been preserved in the database as distinct registration tiers (`registration_cards` table). Contingent managers and local participants can view both passes with their clear respective inclusions.

---

## 3. Rate-Limit Lockout Investigation & Solution

### Root Cause of the 15-Minute Lockout
During local development, users encountered a *"Too many requests from this IP, please try again after 15 minutes"* error. The root cause was an aggressive rate limiter configuration combined with frontend polling behavior:
1. `apiLimiter` was set to a rigid window of 300 requests per 15 minutes across all `/api/` endpoints.
2. The Home page loads 10 endpoints simultaneously on initial load (`Promise.allSettled`).
3. React 18 `StrictMode` runs effects twice in development, doubling initial requests to 20 per page refresh.
4. An automatic 12-second HTTP polling interval for live scores makes ~5 requests per minute per open tab.
5. In local development (`127.0.0.1`), all tabs and requests share the same IP, easily hitting 300 requests within a few minutes of testing.
6. Crucially, `AuthContext.jsx` was catching the resulting `429 Too Many Requests` error and interpreting any error as session expiration (`setUser(null)`), immediately kicking out the admin.

### Fixes Implemented
- **Development Threshold:** In `Backend/src/middleware/rateLimit.middleware.js`, the development `apiLimiter` limit is increased to **10,000 requests per 15 minutes** (production remains protected at 600 requests per 15 minutes).
- **Authentication Bypass on Success:** `authLimiter` is configured with `skipSuccessfulRequests: true`, ensuring legitimate admin logins never consume the brute-force lockout quota.
- **Resilient Auth Context:** `AuthContext.jsx` now only invalidates the session on explicit `401 Unauthorized` status. Temporary `429`, `500`, `502`, `503`, or network disconnects **never** log out the administrator.
- **Safe State Reset:** The rate-limit store is memory-backed; restarting the Node backend server instantly clears any accumulated rate-limit counters if necessary.

---

## 4. UI / UX Corrections & Single-Role Admin

### Login Page Redesign
- Centered, high-contrast container with consistent `#0c1325` background and cyan borders.
- **Sign In as Admin** button repositioned directly below password field with full width and clear visual hierarchy.
- Removed obsolete demo account picker modal and auto-fill buttons.
- Streamlined to single administrative role (`admin`). Public registration workflow is completely removed.

### Admin Accounts
No account ships with a default password. Create an administrator explicitly:
```bash
cd Backend
npm run admin:create -- --email you@example.com --name "Your Name"
# password: hidden prompt, or the ADMIN_PASSWORD environment variable (min. 12 characters)
# add --reset to replace the password of an existing account
```
Passwords are hashed with bcrypt and are never printed or accepted as command-line arguments.

### Zero-Instagram Compliance
All Instagram URLs, handles, and placeholders have been permanently removed across the codebase, seed files, and UI components.

---

## 5. Technology Stack & Architecture

### Frontend
- **Framework:** React 18 with Vite
- **Styling:** Tailwind CSS (custom dark sports theme)
- **Routing:** React Router v6
- **HTTP Client:** Axios with credentials support
- **Icons:** Lucide React
- **Build Output:** Production bundle optimized with zero lint/build errors

### Backend
- **Runtime:** Node.js (v24.x) with Express.js
- **Database:** PostgreSQL (with `pg` connection pool and resilient fallback)
- **Authentication:** JWT with secure HTTP-only cookies
- **Security:** bcryptjs, Helmet, express-rate-limit
- **Media Architecture:** No Multer dependency; relies on static assets (`/images/...`) and URL presets

---

## 6. Database Schema & Migrations

Database tables managed via PostgreSQL:
1. `roles` & `users` (admin accounts are created with `npm run admin:create`)
2. `sports` (15 official sports disciplines)
3. `venues` (Sports venues and campus facilities)
4. `teams` (Collegiate teams, standings, and medal tallies)
5. `matches` (Fixtures, rounds, live scores, score details JSONB)
6. `results` (Final ratified scores with approval status)
7. `leaderboard_rules` (Official championship points formula)
8. `timeline_events` (Chronological schedule)
9. `accommodation_blocks` & `accommodation_steps` (Lodging & guided walkthrough)
10. `announcements` (Priority circulars)
11. `site_content`, `speakers`, `sponsors`, `schedule_slots`, `team_members`, `registration_cards`, `info_cards` (Admin CMS tables)

### Migrations
- `001_initial_schema.sql`: Base tables and foreign key relationships.
- `002_fix_venues_type_constraint.sql`: Relaxed rigid constraints for venues.
- `003_pdf_content_and_admin_cms.sql`: Populates all 15 official sports, 5 coordinators, 2 registration passes, official dates (Dec 10–12, 2026), and slogan.

---

## 7. Installation & Local Setup

### Prerequisites
- Node.js (v18+ or v24+)
- npm (v10+)
- PostgreSQL (running locally on port 5432, db: `asmita_db`)

### Step 1: Environment Files
```bash
# Backend (.env)
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
PGHOST=localhost
PGPORT=5432
PGDATABASE=asmita_db
PGUSER=postgres
PGPASSWORD=<your local postgres password>
JWT_SECRET=<generate a long random string>
JWT_EXPIRES_IN=24h
COOKIE_SECRET=<generate a different long random string>
```

### Step 2: Install Dependencies
```bash
# Backend dependencies
cd Backend
npm install

# Frontend dependencies
cd ../Frontend
npm install
```

### Step 3: Run Database Migrations & Seeds
```bash
cd Backend
npm run migrate
npm run seed          # reference/demo content only; creates no user accounts
npm run admin:create -- --email you@example.com
```

### Step 4: Run Development Servers
```bash
# Terminal 1: Backend API (Port 5000)
cd Backend
npm run dev

# Terminal 2: Frontend Vite (Port 5173)
cd Frontend
npm run dev
```

Visit:
- **Frontend Site:** [http://localhost:5173](http://localhost:5173)
- **Admin Dashboard:** [http://localhost:5173/admin](http://localhost:5173/admin)
- **Backend Health Check:** [http://localhost:5000/health](http://localhost:5000/health)

---

## 8. Verification & Test Suite

Run the full automated test suite covering authentication, sports, match conflict prevention, live scores, campus venues, accommodation walkthrough, leaderboard rules, announcements, and CMS content persistence:

```bash
cd Backend
npm test
```
Result: **29 tests passing across 10 test suites (0 failures).**

To verify the frontend production build:
```bash
cd Frontend
npm run build
```
Result: **Vite production build succeeds cleanly.**

---

## 9. License

Developed for **Asmita 2026 — IIIT Allahabad**. Licensed under ISC.
