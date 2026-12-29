# Hospital Management System (MERN)

A role-based Hospital Management System built with MongoDB, Express, React (Vite), Node.js, and Socket.IO. Supports real-time updates across 9 hospital staff roles covering patient registration, appointments, vitals, prescriptions, lab orders, admissions/discharge clearance, housekeeping tasks, and billing.

## Tech Stack
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs, Socket.IO
- **Frontend:** React, Vite

## Setup & Run (Node.js 20+ required)
1. **MongoDB Atlas:** Create a free cluster, add a database user, and allow your IP under **Network Access**.
2. **Backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env   # Add your MongoDB Atlas URI and JWT_SECRET
   npm run seed           # Seeds staff accounts and sample records (safe to re-run)
   npm start
   ```
3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev            # Runs at http://localhost:3000
   ```
4. **Default Admin Login:** `super@hms.com` / value of `ADMIN_PASSWORD` in `backend/.env`

## Seeded Sample Data
Running `npm run seed` populates 10 staff accounts (covering all 9 roles, with two Doctors) and 5 sample records in each remaining collection: wards, beds, patients (`HMS01`–`HMS05`), medicines, appointments, vitals, prescriptions, lab orders, admissions, tasks, bills, and activity logs.

| Role | Email | Password |
| --- | --- | --- |
| SuperAdmin | `super@hms.com` | `ADMIN_PASSWORD` in `.env` |
| Admin | `admin@hms.com` | `Staff@123` |
| Receptionist | `reception@hms.com` | `Staff@123` |
| Doctor | `doctor1@hms.com`, `doctor2@hms.com` | `Staff@123` |
| Nurse | `nurse@hms.com` | `Staff@123` |
| Pharmacist | `pharmacy@hms.com` | `Staff@123` |
| LabTech | `lab@hms.com` | `Staff@123` |
| Billing | `billing@hms.com` | `Staff@123` |
| Housekeeping | `housekeeping@hms.com` | `Staff@123` |

## End-to-End Workflow (switch roles via Log out or another tab)
1. **SuperAdmin:** Configure staff accounts for each role, plus wards, beds, and medicines.
2. **Receptionist:** Register a patient (auto-assigned sequential ID: `HMS01`, `HMS02`, ...) and book an appointment.
3. **Nurse:** Record patient vitals (BP, temperature, pulse).
4. **Doctor:** Move appointment to **In Consultation**, add a prescription, and order lab tests.
5. **Receptionist:** Admit the patient to a free bed (bed status becomes **Occupied** / red).
6. **Pharmacist / Nurse / LabTech:** Pharmacist marks prescription **Issued** (auto-deducts stock); Nurse marks it **Given**; LabTech updates test steps and enters results.
7. **Doctor:** Mark admission as **Discharge Advised**.
8. **Nurse & Pharmacist:** Give discharge clearance.
9. **Billing:** Generate the bill, mark it **Paid**, and give billing clearance.
10. **Receptionist:** Mark patient **Discharged** (a cleaning task is created automatically).
11. **Admin:** Assign the cleaning task to Housekeeping.
12. **Housekeeping:** Move the task to **In-Progress** and then **Completed**.
13. **Admin:** Mark the task **Inspected** (bed status returns to **Available** / green).

## Project Structure
- `backend/models/index.js` — Mongoose schemas and collections
- `backend/routes/rules.js` — Role permissions and status transition workflows
- `backend/routes/api.js` — Auth, CRUD operations, status transitions, allergy checks, stock deduction, billing, and discharge logic
- `backend/middleware/auth.js` — JWT authentication middleware
- `backend/seed.js` — Idempotent database seed script
- `frontend/src/pages.js` — Field and column definitions for each module
- `frontend/src/Resource.jsx` — Shared form and table component used across modules

## Key Design Decisions
- **Why JWT?** Stateless authentication so every API request identifies the signed-in user and role.
- **Why bcrypt?** Passwords are stored as salted hashes instead of plain text.
- **Why Socket.IO?** Broadcasts real-time updates whenever a staff member changes a record so other open dashboards stay in sync without refreshing.
- **Why enforce role checks on the backend?** Hiding UI buttons alone is not secure; every endpoint validates permissions and allowed state transitions server-side.
- **How is double bed booking prevented?** `findOneAndUpdate` atomically transitions only an `Available` or `Reserved` bed to `Occupied`.
- **Why separate Admin and SuperAdmin?** SuperAdmin manages system setup and staff accounts; Admin handles daily operations and task oversight.

## Notes
- Departments and rooms are stored as text fields on Wards and Beds.
- Dashboard counts and the Activity Log cover operational reporting; there is no separate profile or reports page.
- Lab test charges are currently fixed at INR 300 per test.
