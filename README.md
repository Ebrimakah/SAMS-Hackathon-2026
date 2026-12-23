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

## Public demo accounts

When the backend starts, it creates the following accounts if their email
addresses are not already registered. Passwords are stored as BCrypt hashes.
The faculty demo account is assigned to the Faculty of Physics.

| Role | Email | Password | Dashboard |
| --- | --- | --- | --- |
| Student | `student@sams.com` | `Student@123` | `/student-dashboard` |
| Faculty Staff | `faculty@sams.com` | `Faculty@123` | `/faculty-dashboard` |
| Administrator | `admin@sams.com` | `Admin@123` | `/admin-dashboard` |
| Super Administrator | `superadmin@sams.com` | `Super@123` | `/super-admin-dashboard` |

These are shared public demo credentials, not production credentials. Before
deploying with real data or exposing the backend as a production service, set
`APP_DEMO_ACCOUNTS_ENABLED=false` in the backend environment. Existing accounts
using these four reserved demo email addresses are reconciled at startup:
their BCrypt password, role, active state, and (for Faculty Staff) faculty are
set to the demo values. Existing display names, departments, application rows,
and accounts at all other email addresses are preserved. Do not use these
reserved email addresses for real users.

## Running the backend

The backend requires Java 17 and a PostgreSQL database named `sams_db`.
Set the database password and a private JWT signing key in environment
variables before starting the backend. `DB_URL` and `DB_USERNAME` can
override the default local database URL and username. The demo accounts are
created automatically unless `APP_DEMO_ACCOUNTS_ENABLED=false`. The optional
`BOOTSTRAP_SUPER_ADMIN_EMAIL` and `BOOTSTRAP_SUPER_ADMIN_PASSWORD` variables
can create an initial custom super-administrator before the demo accounts are
bootstrapped; the custom bootstrap is skipped if an active super-administrator
already exists.

In PowerShell:

```powershell
$env:DB_PASSWORD = "<your PostgreSQL password>"
$env:JWT_SECRET = "<a private random value at least 32 characters long>"
cd backend
.\mvnw.cmd spring-boot:run
```

Open the frontend at `http://localhost:5173`, choose **Login**, and enter any
account above. Successful login opens the dashboard associated with that
account's role. For API-level testing, send a `POST` request to
`http://localhost:8081/api/users/login` with JSON containing the account's
`email` and `password`; the response includes the role and bearer token.

Student self-registration is available at `POST /api/users`; it always creates
a `STUDENT` account. Other roles are created by an authenticated
super-administrator.
The custom `BOOTSTRAP_SUPER_ADMIN_*` setup does not run when its email matches
one of the four reserved demo email addresses, so the Administrator and Super
Administrator demo accounts remain separate.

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

### Render backend and Vercel frontend

The Spring Boot API runs separately from Vercel. For the existing Render
service, verify these deployment settings:

1. Deploy the latest `main` branch, which contains the demo-account bootstrap.
   Set the Render service's
   Root Directory to `backend` and deploy it as a Docker web service using
   the `Dockerfile` located in that directory.
2. Attach a Render PostgreSQL database to the service. In the web service's
   private environment settings, configure `DB_URL` as a JDBC URL in the form
   `jdbc:postgresql://<database-host>:5432/<database-name>` (append
   `?sslmode=require` when connecting over an SSL-required external URL),
   `DB_USERNAME`, and `DB_PASSWORD` from the database's connection details.
   Do not paste a full connection URL containing a password into source files,
   issue comments, or public logs.
3. Configure `JWT_SECRET` as a newly generated private random value of at
   least 32 characters. Set `APP_DEMO_ACCOUNTS_ENABLED=true` (or remove it to
   use the default) while these public demo accounts are wanted. Set
   `CORS_ALLOWED_ORIGINS` to the exact
   deployed frontend origin, for example
   `https://sams-hackathon-2026.vercel.app` (no path or trailing slash).
4. In Vercel project settings, set `VITE_API_BASE_URL` to
   `https://sams-hackathon-api.onrender.com`, then redeploy the frontend so
   the production build uses that value.
5. After Render deploys, open
   `https://sams-hackathon-api.onrender.com/api/health`. A successful response
   now verifies that the API can query both `users` and `applications`, not
   only that the process is running. Check Render logs for startup/database
   errors if this returns an error.
6. Visit the Vercel site, sign in with each account in the demo table above,
   and confirm the matching dashboard is shown. The accounts are created on
   application startup only after the backend change is deployed and the
   configured database is reachable.
   Render logs should show that reserved demo-account reconciliation started
   and finished, followed by created, reconciled, or verified status lines
   for each email and role. If logs say the bootstrap is disabled, set
   `APP_DEMO_ACCOUNTS_ENABLED=true` and redeploy. These logs never include
   passwords or hashes. Login failures are logged by category only:
   `account_not_found`, `account_inactive`, `stored_password_not_bcrypt`,
   `password_mismatch`, or unsupported role. Compare the category at the time
   of the failed request with the startup reconciliation lines; no submitted
   or stored password material is logged.

### Slow first login on Render

When the login screen opens, the frontend starts a `GET /api/health` request to
warm the backend and database. Submitting the form waits for that check, then
sends one `POST /api/users/login` request; login is not automatically retried.
After a successful response, each role dashboard loads its data separately;
the Super Administrator dashboard loads applications and users in parallel.
The authentication code performs a database user lookup, BCrypt verification,
and JWT signing, with no external service calls. On a Render free web service,
the first request after the service has spun down can take much longer while
Render starts the instance. Use the Render paid always-on instance to avoid
that free-tier spin-down delay; do not add periodic artificial requests.

To find where a delay occurs, open the browser Developer Tools **Network** tab,
sign in, and compare the duration of `POST /api/users/login` with the
dashboard's `GET /api/applications` (and, for Super Administrator,
`GET /api/users`). If the login POST itself is slow after inactivity but quick
on subsequent requests, that points to cold start. If it is consistently slow,
check Render request and database logs for that request before changing
application timeouts or the database pool.

The backend uses Hibernate `ddl-auto=update` to create/update mapped tables
and columns without deleting existing records. No separate migration system
is currently configured. To verify demo-account state directly, use the
Render database's private SQL console and run:

```sql
SELECT email, role, active,
       CASE WHEN password LIKE '$2%' THEN 'bcrypt' ELSE 'not-bcrypt' END AS password_storage
FROM users
WHERE email IN (
    'student@sams.com',
    'faculty@sams.com',
    'admin@sams.com',
    'superadmin@sams.com'
)
ORDER BY email;
```

The organization and notification schema adds relational faculty, department,
office, student, document, and notification records while retaining the
existing application text fields for compatibility. Faculty catalog inserts
and legacy relationship backfills are **not** run automatically. The reviewed,
idempotent SQL scripts are in
`backend/src/main/resources/db/manual/`; they must be inspected and applied
separately by an authorized database operator. Do not execute them against
production as part of local development. Department and office catalog entries
are managed by a Super Administrator after the faculty catalog has been
initialized.

Expect four rows with the corresponding roles `STUDENT`, `FACULTY_STAFF`,
`ADMINISTRATOR`, and `SUPER_ADMIN`, all active, and `bcrypt` password storage.
This query does not return password hashes. If an account already exists, the
bootstrap repairs its role, active state, and password only when its full name
matches the corresponding `Demo ...` name. A same-email account with a
different name is left unchanged and produces a startup warning. Verify its
ownership before changing that record; do not delete it or expose credentials.

For a fresh production database, set
`BOOTSTRAP_SUPER_ADMIN_NAME`, `BOOTSTRAP_SUPER_ADMIN_EMAIL`, and
`BOOTSTRAP_SUPER_ADMIN_PASSWORD` in the backend's private environment settings.
Use a custom email that is not one of the four reserved demo addresses. Do not
commit these values.
To reset an existing active super-administrator's password, set
`BOOTSTRAP_SUPER_ADMIN_RESET_EXISTING=true` for one deployment, then remove or
set it back to `false` after the deployment succeeds. It only updates the
active super-administrator matching `BOOTSTRAP_SUPER_ADMIN_EMAIL`.

Uploaded documents need durable storage on the backend host. Set
`DOCUMENT_STORAGE_DIRECTORY` to a mounted persistent volume path; otherwise
files may be lost when the service restarts or is redeployed. Production data
is separate from the local database unless explicitly migrated.
