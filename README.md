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

## Deploying online

The frontend can be deployed to Vercel from this repository by setting the
project's Root Directory to `frontend`. Vercel will build it with the existing
Vite scripts; `frontend/vercel.json` routes client-side pages to the SPA entry
point. Set `VITE_API_BASE_URL` in the Vercel project to the deployed backend
URL (for example, `https://your-api.example.com`).

The Spring Boot API must run separately from Vercel. It can be deployed as a
Docker web service from the `backend` directory. Configure `DB_URL` as a JDBC
PostgreSQL URL, plus `DB_USERNAME`, `DB_PASSWORD`, a private `JWT_SECRET` of
at least 32 characters, and `CORS_ALLOWED_ORIGINS` with the exact Vercel site
origin. For a fresh production database, set
`BOOTSTRAP_SUPER_ADMIN_NAME`, `BOOTSTRAP_SUPER_ADMIN_EMAIL`, and
`BOOTSTRAP_SUPER_ADMIN_PASSWORD` in the backend's private environment settings.
Do not commit these values.
To reset an existing active super-administrator's password, set
`BOOTSTRAP_SUPER_ADMIN_RESET_EXISTING=true` for one deployment, then remove or
set it back to `false` after the deployment succeeds. It only updates the
active super-administrator matching `BOOTSTRAP_SUPER_ADMIN_EMAIL`.

Uploaded documents need durable storage on the backend host. Set
`DOCUMENT_STORAGE_DIRECTORY` to a mounted persistent volume path; otherwise
files may be lost when the service restarts or is redeployed. Production data
is separate from the local database unless explicitly migrated.
