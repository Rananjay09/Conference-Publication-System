# Conference-Publication-System
This is a Software Engineering's Project Based Learning(PBL) for Fifth Semester BTech
# Conference Publication System (CPS)

A full-stack **MERN** (MongoDB, Express.js, React, Node.js) academic conference management platform inspired by Microsoft CMT, EasyChair, and OpenConf. Built for a Software Engineering Project-Based Learning (PBL) demonstration.

---

## Key Features Implemented

### Public Conference Portal
- **Homepage**: Hero showcase, featured academic conferences, important deadlines table, research areas directory, and peer-review lifecycle overview.
- **Conference Directory**: Search and filter conferences by title/institution, research area, lifecycle status (`open`, `review`, `closed`), and timeframe (`upcoming`, `past`).
- **Conference Details & CFP**: Banner, venue/dates, organizer/chair details, research tracks, Call for Papers, formatting rules, paper categories, and direct paper submission entry.

### Role-Based Workspaces & Demo Access Switcher
A top-bar **Demo Role Switcher** (clearly separated from production authentication) lets evaluators switch instantaneously between the five Level 0 DFD actors:
1. **Author** (`Dr. Aarav Sharma`)
   - Author dashboard with submission KPIs, deadlines, and filterable "My Submissions" table.
   - Multi-section paper submission form (metadata, dynamic co-authors, PDF upload with format/15 MB size validation and progress bar, Save as Draft / Submit).
   - Automatic unique Submission ID generation (`CPS-YYYY-ACRONYM-NNN`).
   - Submission details view with manuscript version history, metadata/file updates before deadline, paper withdrawal, double-blind peer review feedback, published decision, and author rebuttal submission.
2. **Reviewer** (`Prof. Elena Vance`)
   - Reviewer dashboard with assigned papers, deadlines, and invitation accept/decline actions.
   - Structured double-blind review form (5 scoring criteria `1–5`, automatic overall score calculation, 7-level recommendation, strengths/weaknesses/comments, draft saving, and final review locking).
   - Conflict of interest declaration and confidential Program Committee discussion + author rebuttal viewing.
3. **Conference Chair** (`Prof. Vikram Mehta`)
   - Chair dashboard with real-time MongoDB KPIs, submission status Recharts bar chart, and reviewer workload panel.
   - Searchable/filterable Paper Management table.
   - Manual Reviewer Assignment with **explainable keyword-based reviewer recommendations** and **strict Conflict of Interest (COI) blocking**.
   - Editorial Decision Desk displaying review scores, calculated averages, author rebuttals, review reopening, manual Accept / Accept with Revision / Reject controls, decision publishing, and bulk author notification.
4. **Organizer** (`Dr. Sophia Chen`)
   - Organizer dashboard and conference lifecycle management (`draft`, `open`, `review`, `closed`, `archived`).
   - Complete Conference & Call for Papers creation/editing form (tracks, paper categories, 4 milestone deadlines, CFP guidelines).
   - Conference Reports & **CSV Export**.
5. **Administrator** (`Marcus Reid`)
   - System-level statistics, User & Role Management (search, role assignment, activate/deactivate accounts), conference oversight, and immutable **Audit Logs**.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts
- **Backend**: Node.js, Express.js, Express Validator, Multer (PDF uploads)
- **Database**: MongoDB with Mongoose ODM (10 relational collections + automatic `mongodb-memory-server` fallback if local MongoDB is not running during demo/development)

---

## Project Structure

```text
conference-publication-system/
├── client/
│   ├── public/assets/              # Verified academic & conference photography
│   └── src/
│       ├── components/             # Layout (Navbar, Sidebar, Topbar) & common UI
│       ├── context/                # DemoRoleContext (role switching & notifications)
│       ├── pages/
│       │   ├── public/             # Home, Conference List, Conference Details, CFP, About, Contact
│       │   ├── author/             # Author Dashboard, Submissions, Submit Form, Details
│       │   ├── reviewer/           # Reviewer Dashboard, Assignments, Review Evaluation
│       │   ├── chair/              # Chair Dashboard, Paper Management, Reviewer Assignment, Decisions
│       │   ├── organizer/          # Organizer Dashboard, Conference Management, Conference Form
│       │   ├── admin/              # Admin Dashboard, User Management, Audit Logs
│       │   └── shared/             # Reports & CSV Export, Profile & Expertise
│       ├── routes/                 # Role-guarded React Router configuration
│       ├── services/               # Modular Axios REST clients
│       └── utils/                  # Formatters & role metadata
├── server/
│   ├── config/database.js          # MongoDB connection + dev memory fallback
│   ├── controllers/                # Modular REST controllers
│   ├── middleware/                 # Demo role RBAC, validation, Multer PDF upload, errors
│   ├── models/                     # 10 Mongoose schemas (User, Conference, Submission, etc.)
│   ├── routes/                     # Express routers
│   ├── seed/                       # Realistic academic conference seed data + sample PDFs
│   ├── utils/                      # Submission ID generator, score calculator, CSV & audit logger
│   ├── app.js
│   ├── server.js
│   └── .env.example
└── package.json                    # Root scripts
```

---

## Setup & Running Locally

### Prerequisites
- Node.js v18+ (tested on Node v24.18.1) and npm
- MongoDB Community Server (local `mongodb://127.0.0.1:27017/cps_db`) or MongoDB Atlas URI  
  *(Note: In development, if no local MongoDB daemon is reachable and `ALLOW_MEMORY_FALLBACK=true`, the server automatically boots an in-memory MongoDB instance and seeds realistic sample data on startup so the prototype works immediately.)*

### 1. Install Dependencies
From the project root (`Prototype/`):
```bash
npm run install:all
```

### 2. Configure Environment Variables
Backend (`server/.env`, copied from `server/.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cps_db
CLIENT_URL=http://localhost:5173
ALLOW_MEMORY_FALLBACK=true
NODE_ENV=development
```

Frontend (`client/.env.example` — Vite proxy forwards `/api` and `/uploads` to `http://localhost:5000`):
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Seed Sample Data (Optional when using persistent MongoDB)
```bash
npm run seed
```
This populates 11 users (including 5 demo role profiles and 5+ reviewers), 4 conferences (`ICAI 2027`, `ICDS 2027`, `ICSE-Symp 2027`, `ISCS 2025`), 9 research submissions with downloadable PDF manuscripts, reviewer assignments, reviews, conflicts of interest, PC discussions, rebuttals, notifications, and audit logs.

### 4. Start Backend & Frontend
Start both servers concurrently from the root directory:
```bash
npm run dev
```
Or run them in separate terminals:
- Backend API (`http://localhost:5000`): `npm run dev:server`
- Frontend UI (`http://localhost:5173`): `npm run dev:client`

### 5. Demo Role Switching During Evaluation
Use the **Demo Role** selector in the public header or dashboard top bar to switch between **Author**, **Reviewer**, **Conference Chair**, **Organizer**, and **Administrator**. Switching roles updates the active user profile, sidebar navigation, restricted route guards, and API headers immediately.
