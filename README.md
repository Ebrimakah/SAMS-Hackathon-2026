# Student Application Forwarding and Tracking System
A web-based platform for forwarding and tracking student requests at Baku State University.

Students select their faculty when submitting a request. The request is routed
to that faculty's staff first; staff can process it there or forward it to
central Administration when needed. This is a request-tracking workflow, not an
admissions decision process: staff provide feedback, request information, or
complete the request rather than rejecting a student application. Feedback and
any completed document are available in the student's application details.
The interface supports English and Azerbaijani; the language selector applies
across dashboards and remembers the selection between pages.
The home page also includes Mazun, an FAQ assistant for application submission,
tracking, documents, faculty routing, and account access.

## Running the backend

The backend requires Java 17 and a PostgreSQL database named `sams_db`.
Set the database password and a private JWT signing key in environment
variables before starting the backend. `DB_URL` and `DB_USERNAME` can
override the default local database URL and username. Set both bootstrap
super-administrator variables on first startup to create the initial
super-administrator account; the bootstrap is skipped once one exists.

In PowerShell:

```powershell
$env:DB_PASSWORD = "<your PostgreSQL password>"
$env:JWT_SECRET = "<a private random value at least 32 characters long>"
$env:BOOTSTRAP_SUPER_ADMIN_EMAIL = "<administrator email>"
$env:BOOTSTRAP_SUPER_ADMIN_PASSWORD = "<private password of 8 to 72 characters>"
cd backend
.\mvnw.cmd spring-boot:run
```

Student self-registration is available at `POST /api/users`; it always creates
a `STUDENT` account. Other roles are created by an authenticated
super-administrator.

On startup, existing request records are retained. Legacy `Approved` requests
are mapped to `Completed`; legacy `Rejected` requests are returned to `Submitted`
with a staff-review note; and `Forwarded` requests are mapped to
`Forwarded to Administration`. Legacy requests without a verified student
email remain in the database and are not assigned to a student by matching
names alone.

## Running the frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend calls the backend at `http://localhost:8081` by default. Set
`VITE_API_BASE_URL` when using a different backend URL.
