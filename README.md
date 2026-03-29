# EduMerge Admission Management & CRM

A full-stack MERN application for managing college admissions — including seat matrix configuration, applicant registration, document verification, seat allocation, and admission confirmation with generated admission numbers.

---

## Changelog

### v1.1 (Fixed)
- Added **Admission Mode** field (Government / Management / Both) to Program model, Program form UI, and program table display — as required by BRS §2.1
- Added **Reject Applicant** button on both the Applicants list page and the Applicant Detail page — wired to `POST /api/allocation/reject` (backend already existed)

---



### Prerequisites
- Node.js >= 18
- MongoDB (local or Atlas)
- npm >= 9

---

### Backend

```bash
cd backend
cp .env.example .env       # Fill MONGO_URI and JWT_SECRET
npm install
npm run dev                # Starts API on http://localhost:5000
```

#### Environment Variables (`backend/.env`)
| Variable        | Description                        | Example                          |
|-----------------|-----------------------------------|----------------------------------|
| `PORT`          | API server port                   | `5000`                           |
| `MONGO_URI`     | MongoDB connection string         | `mongodb://localhost:27017/edumerge` |
| `JWT_SECRET`    | Secret for JWT signing            | `supersecret_change_me`          |
| `JWT_EXPIRES_IN`| JWT expiry duration               | `7d`                             |

---

### Frontend

```bash
cd frontend
cp .env.example .env       # Fill VITE_API_URL
npm install
npm run dev                # Starts UI on http://localhost:5173
```

#### Environment Variables (`frontend/.env`)
| Variable        | Description               | Example                      |
|-----------------|--------------------------|------------------------------|
| `VITE_API_URL`  | Backend API base URL     | `http://localhost:5000`      |

---

### Seed Demo Data

Run the seed script to create demo users and sample institution data:

```bash
cd backend
node src/config/seed.js
```

This creates:

| Role       | Email                       | Password     |
|------------|----------------------------|--------------|
| Admin      | admin@edumerge.com         | Admin@123    |
| Officer    | officer@edumerge.com       | Officer@123  |
| Management | management@edumerge.com    | Mgmt@123     |

Also creates: EduMerge Institute of Technology → Main Campus → 3 Departments → 3 Programs (CSE UG, ECE UG, M.Tech CS) with KCET / COMEDK / Management quotas pre-configured.

---

### Register Admin User Manually (API)

```http
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Admin",
  "email": "admin@edumerge.com",
  "password": "Admin@123",
  "role": "admin"
}
```

---

## Application Modules

### Role-Based Access

| Module              | Admin | Officer | Management |
|---------------------|-------|---------|------------|
| Dashboard           | ✓     | ✓       | ✓ (view)   |
| Institutions        | ✓     | —       | —          |
| Campuses            | ✓     | —       | —          |
| Departments         | ✓     | —       | —          |
| Programs            | ✓     | —       | —          |
| Applicants          | ✓     | ✓       | —          |
| Seat Allocation     | ✓     | ✓       | —          |

---

### Admission Number Format

```
INST_CODE/YEAR/COURSE_TYPE/PROGRAM_CODE/QUOTA_TYPE/SEQUENCE
```

**Example:** `EMIT/2025/UG/CSE/KCET/0001`

- Sequence is padded to 4 digits, incremented per program+quota+year combination
- Generated only when admission status becomes `Confirmed`
- Immutable once assigned (cannot be modified via any update path)

---

### Allocation Workflow

1. **Check Availability** — Select program + quota, view live seat fill widget
2. **Allocate Seat** — Select eligible applicant (status: Applied), click Allocate → status becomes `Allocated`
3. **Confirm Admission** — Only when `feeStatus = Paid`. Generates admission number atomically, status → `Confirmed`, `filledSeats` incremented via `$inc`

---

### Business Rules Enforced

1. `filledSeats < totalSeats` per quota — else HTTP 409 "Quota Full"
2. Admission number generated **only** at `Confirmed` status
3. Confirmation blocked if `feeStatus !== 'Paid'`
4. `admissionNumber` is immutable (pre-save hook + controller guard)
5. All seat increments are atomic using MongoDB `$inc`
6. Role middleware enforced on every protected route

---

## Architecture Decisions

### Atomic Seat Increment
Rather than reading `filledSeats`, incrementing in JS, and saving, the confirmation controller uses:
```js
Program.updateOne(
  { _id: program, 'quotas.quotaType': quota },
  { $inc: { 'quotas.$.filledSeats': 1 } },
  { session }
)
```
This prevents race conditions when two officers confirm simultaneously.

### Immutable Admission Number
Two safeguards:
1. Mongoose pre-save hook blocks re-modification
2. Controller checks `applicant.admissionNumber` is falsy before proceeding

### Mongoose Session / Transactions
The `allocate` and `confirm` endpoints use `mongoose.startSession()` + `session.startTransaction()` to ensure the applicant status update and seat counter increment are atomic.

### JWT Role Middleware
All routes use `protect` (validates token) + optional `roleGuard('admin', 'officer')` which checks `req.user.role`. Management users can only read dashboard data.

### Cascade Master Setup
Institution → Campus → Department → Program follows a hierarchical structure. Each entity stores a reference to its parent, enabling filtered dropdowns on the frontend (e.g., selecting a campus filters departments).

---

## Tech Stack

| Layer     | Technology                                    |
|-----------|----------------------------------------------|
| Runtime   | Node.js 18+                                  |
| API       | Express.js 4                                 |
| Database  | MongoDB with Mongoose 8                      |
| Auth      | JWT (jsonwebtoken) + bcryptjs                |
| Frontend  | React 18 + Vite                              |
| Routing   | React Router v6                              |
| HTTP      | Axios                                        |
| Styling   | Tailwind CSS 3 (custom components, no UI lib)|
| Charts    | Recharts                                     |
| Fonts     | DM Sans (body) + Sora (headings) via Google  |

---

## AI Tools Used

**Claude (Anthropic)** — used to scaffold the project structure, generate all Mongoose models with validation hooks, implement business rule logic (quota validation, admission number generation, seat-locking mechanism), and design React component layouts.

All business logic including atomic seat increment using MongoDB transactions, the immutable admission number pattern, JWT role middleware design, and cascade master setup was reviewed, understood, and validated by the developer before integration.

---

## Project Structure

```
edumerge-admission/
├── backend/
│   ├── src/
│   │   ├── config/         # DB connection, seed script
│   │   ├── models/         # Mongoose schemas (User, Institution, Campus, Department, Program, Applicant)
│   │   ├── controllers/    # Business logic (auth, institution, campus, department, program, applicant, allocation, dashboard)
│   │   ├── routes/         # Express route definitions
│   │   ├── middleware/      # JWT auth, role guard, error handler
│   │   └── utils/          # Admission number generator, seat checker
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios instance + domain API calls
│   │   ├── components/     # SidebarLayout, Modal, PageHeader, StatusBadge, Spinner, EmptyState
│   │   ├── pages/
│   │   │   ├── auth/       # LoginPage
│   │   │   ├── masters/    # Institutions, Campuses, Departments, Programs
│   │   │   ├── applicants/ # ApplicantsList, ApplicantDetail, CreateApplicant
│   │   │   ├── allocation/ # AllocationPage (3-step wizard)
│   │   │   └── dashboard/  # DashboardPage with charts
│   │   ├── context/        # AuthContext with role
│   │   ├── routes/         # ProtectedRoute, RoleRoute, PublicRoute
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```
