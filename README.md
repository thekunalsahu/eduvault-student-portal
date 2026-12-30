# EduVault — Student Login, Registration & Details Portal

A full-stack Student & Teacher portal built with:
- **Frontend**: React 19 + Vite (vibrant purple UI, 3D illustrations, smooth animations, multi-step registration wizard)
- **Backend**: Node.js + Express 5 REST API with `crypto.scryptSync` password hashing & Bearer session tokens
- **Database**: SQLite (built-in `node:sqlite`, stored in `server/data/students.db`)

## User Flow
1. **Student | Teacher** pill toggle on the landing page.
2. **Student → Create Account**: Animated 3-step registration form saves the student's account + full details (Personal, Contact, Address, Guardian, Academic, Skills, Notes) to SQLite via `POST /api/auth/register`.
3. **After Submit**: Shows a confirmation screen with their Roll Number and lets them either **Add Another New User** (fresh blank form) or **Log In to View My Details**.
4. **Student → Log In**: Verifies email & password via `POST /api/auth/login`. Once verified, the student sees **only their own saved details** (`GET /api/me`), can **use/copy/print/export** them, **edit only their own details** (`PUT /api/me`), or change password (`PUT /api/me/password`).
5. **Forgot Password?**: Self-service reset verified with registered **Email + Date of Birth + Phone Number** (`POST /api/auth/reset-password`).
6. **Teacher → Log In**: Authenticated teachers can search, filter, view, edit, export, and delete student records in the directory.

## Demo Accounts
- **Student**: `aarav.sharma@example.com` / `Student@123`
- **Teacher**: `teacher@eduvault.edu` / `Teacher@123`

## REST API Endpoints
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/health` | Public | Server & SQLite status |
| `POST` | `/api/auth/register` | Public | Create student account & save details |
| `POST` | `/api/auth/login` | Public | Login as Student or Teacher |
| `POST` | `/api/auth/logout` | Auth | Logout & delete session token |
| `POST` | `/api/auth/reset-password` | Public | Reset student password (Email + DOB + Phone) |
| `GET` | `/api/me` | Auth | Fetch logged-in user's own profile |
| `PUT` | `/api/me` | Student | Edit logged-in student's own details only |
| `PUT` | `/api/me/password` | Student | Change logged-in student's password |
| `GET` | `/api/stats` | Teacher | Directory statistics |
| `GET` | `/api/students` | Teacher | List/search/filter all students |
| `GET` | `/api/students/:id` | Owner / Teacher | View one student (ownership enforced) |
| `PUT` | `/api/students/:id` | Owner / Teacher | Update one student (ownership enforced) |
| `DELETE` | `/api/students/:id` | Teacher | Delete a student record |

## Run Locally
```powershell
cd C:\Users\student\Videos\student-portal
node server/server.js
```
Open `http://localhost:5000` in your browser.
*(Rebuild frontend after UI changes with `cd client; npm.cmd run build`.)*
